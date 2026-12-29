"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";

import { z } from "zod";

import { DEVELOPER_SEGMENT, SEGMENTS, type SegmentId } from "@/data/segments";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { CUSTOM_PLAN, PLANS } from "@/lib/plans";
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";
import { parseAmount } from "@/lib/utils";
import { reportWarning } from "@/server/errors/watch";

import { seatsRefusal } from "./billing/plan";
import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { provisionUntilReady } from "./provision/run";
import { getPresentation, getSession } from "./session";

const schema = z.object({ companyId: z.uuid(), value: z.string().trim().max(20) });
const FAILED = "Não consegui salvar. Tente de novo.";
const NOT_ADMIN = "Entre de novo em /admin.";

/** A frase que recusa, quando quem pede não está na visão de administrador, fora de uma apresentação. */
async function adminRefusal() {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return NOT_ADMIN;
  if (await getPresentation()) return "Saia da apresentação para mudar uma empresa.";
  return null;
}

/** As faturas em aberto passam a ter o valor novo, como as próximas. */
async function repriceOpen(admin: SupabaseAdmin, companyId: string, value: number) {
  const saved = await admin.from("invoices").update({ value }).eq("company_id", companyId).eq("status", "pendente");
  if (saved.error) throw new Error(saved.error.message);
}

/**
 * Lança o valor combinado com uma empresa (plano Empresarial). Vazio tira o valor combinado.
 * Em quem já assinou ou pediu a assinatura, muda também o que ela paga.
 */
export async function setAgreedPrice(input: z.input<typeof schema>): Promise<SaveResult> {
  const denied = await adminRefusal();
  if (denied) return { ok: false, error: denied };

  const parsed = schema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId, value: text } = parsed.data;

  if (text === "") {
    const removed = await admin.from("agreed_prices").delete().eq("company_id", companyId);
    if (removed.error) return { ok: false, error: FAILED };
    await mirrorCompany(companyId);
    revalidatePath("/dashboard/admin/assinaturas");
    return { ok: true };
  }

  // Só o jeito brasileiro: "899.90" viraria 89.990 se o ponto fosse tirado sem conferir.
  const value = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(text) ? parseAmount(text) : Number.NaN;
  if (!(value >= 5 && value <= 100_000)) {
    return { ok: false, error: "Digite o valor em reais, como 899,90. O mínimo é 5,00." };
  }

  const current = await admin.from("subscriptions").select("ended_at").eq("company_id", companyId).maybeSingle();
  if (current.error) return { ok: false, error: FAILED };

  if (current.data && !current.data.ended_at) {
    try {
      const saved = await admin
        .from("subscriptions")
        .update({
          value,
          plan: CUSTOM_PLAN.id,
          seats: CUSTOM_PLAN.seats,
          storage_gb: CUSTOM_PLAN.storageGb,
          photos_per_record: CUSTOM_PLAN.photos,
        })
        .eq("company_id", companyId);
      if (saved.error) throw new Error(saved.error.message);
      await repriceOpen(admin, companyId, value);
    } catch (error) {
      reportWarning("valor combinado: não consegui mudar a assinatura", error);
      return { ok: false, error: FAILED };
    }
  }

  const stored = await admin
    .from("agreed_prices")
    .upsert({ company_id: companyId, value, updated_at: new Date().toISOString() });
  if (stored.error) return { ok: false, error: FAILED };

  await mirrorCompany(companyId);
  revalidatePath("/dashboard/admin/assinaturas");
  return { ok: true };
}

const planSchema = z.object({ companyId: z.uuid(), plan: z.enum(PLANS.map((plan) => plan.id)) });

/** Troca o plano de quem já assinou: muda o valor das faturas em aberto e o que a conta libera. */
export async function setCompanyPlan(input: z.input<typeof planSchema>): Promise<SaveResult> {
  const denied = await adminRefusal();
  if (denied) return { ok: false, error: denied };

  const parsed = planSchema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId } = parsed.data;
  const plan = PLANS.find((item) => item.id === parsed.data.plan) ?? PLANS[0];

  const current = await admin.from("subscriptions").select("active_since").eq("company_id", companyId).maybeSingle();
  if (current.error || !current.data?.active_since) return { ok: false, error: FAILED };
  const refusal = await seatsRefusal(admin, companyId, plan);
  if (refusal) return { ok: false, error: refusal };

  try {
    const saved = await admin
      .from("subscriptions")
      .update({
        value: plan.price,
        plan: plan.id,
        seats: plan.seats,
        storage_gb: plan.storageGb,
        photos_per_record: plan.photos,
      })
      .eq("company_id", companyId);
    if (saved.error) throw new Error(saved.error.message);
    // Sai o valor combinado: a empresa passou para um plano de preço fixo.
    const removed = await admin.from("agreed_prices").delete().eq("company_id", companyId);
    if (removed.error) throw new Error(removed.error.message);
    await repriceOpen(admin, companyId, plan.price);
  } catch (error) {
    reportWarning("plano: não consegui mudar a assinatura", error);
    return { ok: false, error: FAILED };
  }

  await mirrorCompany(companyId);
  revalidatePath("/dashboard/admin/assinaturas");
  return { ok: true };
}

const paymentSchema = z.object({ companyId: z.uuid(), invoice: z.string().max(80).nullable() });

/** O PIX entrou na conta: quita a fatura (ou o primeiro pagamento, sem fatura) e cria a do mês seguinte. */
export async function confirmPayment(input: z.input<typeof paymentSchema>): Promise<SaveResult> {
  const denied = await adminRefusal();
  if (denied) return { ok: false, error: denied };

  const parsed = paymentSchema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId, invoice } = parsed.data;

  const done = await admin.rpc("confirm_pix_payment", { target: companyId, invoice });
  if (done.error) {
    reportWarning("pagamento: não consegui confirmar", done.error);
    return { ok: false, error: "Não consegui confirmar. Atualize a página e confira se já não foi feito." };
  }

  await mirrorCompany(companyId);
  // Cliente pagante ganha o projeto próprio, quando essa parte estiver ligada.
  after(() => provisionUntilReady());
  revalidatePath("/dashboard/admin/assinaturas");
  return { ok: true };
}

/** Encerra a assinatura ou descarta o pedido. O que já venceu continua em aberto. */
export async function endSubscription(companyId: string): Promise<SaveResult> {
  const denied = await adminRefusal();
  if (denied) return { ok: false, error: denied };

  const parsed = z.uuid().safeParse(companyId);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };

  const done = await admin.rpc("end_pix_subscription", { target: parsed.data });
  if (done.error) {
    reportWarning("pagamento: não consegui encerrar a assinatura", done.error);
    return { ok: false, error: FAILED };
  }

  await mirrorCompany(parsed.data);
  revalidatePath("/dashboard/admin/assinaturas");
  return { ok: true };
}

const segmentSchema = z.object({
  companyId: z.uuid(),
  segment: z.enum(SEGMENTS.map((segment) => segment.id) as [SegmentId, ...SegmentId[]]),
});

/** A conta usa um segmento só; a troca, pedida pelo WhatsApp, é feita aqui. */
export async function setCompanySegment(input: z.input<typeof segmentSchema>): Promise<SaveResult> {
  const denied = await adminRefusal();
  if (denied) return { ok: false, error: denied };

  const parsed = segmentSchema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId, segment } = parsed.data;
  // O painel do desenvolvedor só entra na própria conta, nunca na de um cliente.
  if (segment === DEVELOPER_SEGMENT && (await getSession())?.account.companyId !== companyId) {
    return { ok: false, error: "Este segmento é só da sua própria conta." };
  }
  const saved = await admin.from("companies").update({ segment }).eq("id", companyId);
  if (saved.error) return { ok: false, error: FAILED };

  await mirrorCompany(parsed.data.companyId);
  revalidatePath("/dashboard/admin/assinaturas");
  return { ok: true };
}
