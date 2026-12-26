"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { z } from "zod";

import { SEGMENTS, type SegmentId } from "@/data/segments";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { CUSTOM_PLAN, PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseAmount } from "@/lib/utils";
import { reportWarning } from "@/server/errors/watch";

import { updateSubscriptionValue } from "./billing/asaas";
import { billingConfig } from "./billing/config";
import { syncInvoices } from "./billing/invoices";
import { seatsRefusal } from "./billing/plan";
import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getPresentation } from "./session";

const schema = z.object({ companyId: z.uuid(), value: z.string().trim().max(20) });
const FAILED = "Não consegui salvar. Tente de novo.";

/**
 * Lança o valor combinado com uma empresa (plano Empresarial). Vazio tira o valor combinado.
 * Em quem já assinou, muda a assinatura no Asaas antes de gravar aqui.
 */
export async function setAgreedPrice(input: z.input<typeof schema>): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para mudar valores." };

  const parsed = schema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId, value: text } = parsed.data;

  if (text === "") {
    const removed = await admin.from("agreed_prices").delete().eq("company_id", companyId);
    if (removed.error) return { ok: false, error: FAILED };
    await mirrorCompany(companyId);
    revalidatePath("/admin/assinaturas");
    return { ok: true };
  }

  // Só o jeito brasileiro: "899.90" viraria 89.990 se o ponto fosse tirado sem conferir.
  const value = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(text) ? parseAmount(text) : Number.NaN;
  if (!(value >= 5 && value <= 100_000)) {
    return { ok: false, error: "Digite o valor em reais, como 899,90. O mínimo é 5,00." };
  }

  const current = await admin
    .from("subscriptions")
    .select("asaas_subscription_id")
    .eq("company_id", companyId)
    .maybeSingle();
  if (current.error) return { ok: false, error: FAILED };

  const subscriptionId = current.data?.asaas_subscription_id;
  if (subscriptionId) {
    const config = billingConfig();
    if (!config) return { ok: false, error: "Falta a chave do Asaas neste site. O valor não mudou." };
    try {
      const description = `Mensalidade do SIGRA, plano ${CUSTOM_PLAN.name}`;
      const updated = await updateSubscriptionValue(config, subscriptionId, value, description);
      if (updated.value !== value) return { ok: false, error: "O Asaas não mudou o valor. Ajuste no painel dele." };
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
    } catch (error) {
      reportWarning("valor combinado: não consegui mudar a assinatura", error);
      return { ok: false, error: "Não consegui mudar no Asaas. Tente de novo em instantes." };
    }
    // O valor já mudou lá. Se só a leitura das faturas falhar, o aviso do Asaas atualiza depois.
    await syncInvoices(admin, config, companyId, subscriptionId).catch((error) =>
      reportWarning("valor combinado: não consegui atualizar as faturas", error),
    );
  }

  const stored = await admin
    .from("agreed_prices")
    .upsert({ company_id: companyId, value, updated_at: new Date().toISOString() });
  if (stored.error) return { ok: false, error: FAILED };

  await mirrorCompany(parsed.data.companyId);
  revalidatePath("/admin/assinaturas");
  return { ok: true };
}

const planSchema = z.object({ companyId: z.uuid(), plan: z.enum(PLANS.map((plan) => plan.id)) });

/** Troca o plano de quem já assinou: muda o valor no Asaas e o que a conta libera. */
export async function setCompanyPlan(input: z.input<typeof planSchema>): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para mudar valores." };

  const parsed = planSchema.safeParse(input);
  const admin = createAdminClient();
  const config = billingConfig();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  if (!config) return { ok: false, error: "Falta a chave do Asaas neste site. O plano não mudou." };
  const { companyId } = parsed.data;
  const plan = PLANS.find((item) => item.id === parsed.data.plan) ?? PLANS[0];

  const current = await admin
    .from("subscriptions")
    .select("asaas_subscription_id")
    .eq("company_id", companyId)
    .maybeSingle();
  const subscriptionId = current.data?.asaas_subscription_id;
  if (current.error || !subscriptionId) return { ok: false, error: FAILED };
  const refusal = await seatsRefusal(admin, companyId, plan);
  if (refusal) return { ok: false, error: refusal };

  try {
    const description = `Mensalidade do SIGRA, plano ${plan.name}`;
    const updated = await updateSubscriptionValue(config, subscriptionId, plan.price, description);
    if (updated.value !== plan.price) return { ok: false, error: "O Asaas não mudou o valor. Ajuste no painel dele." };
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
  } catch (error) {
    reportWarning("plano: não consegui mudar a assinatura", error);
    return { ok: false, error: "Não consegui mudar no Asaas. Tente de novo em instantes." };
  }
  await syncInvoices(admin, config, companyId, subscriptionId).catch((error) =>
    reportWarning("plano: não consegui atualizar as faturas", error),
  );

  await mirrorCompany(parsed.data.companyId);
  revalidatePath("/admin/assinaturas");
  return { ok: true };
}

const segmentSchema = z.object({
  companyId: z.uuid(),
  segment: z.enum(SEGMENTS.map((segment) => segment.id) as [SegmentId, ...SegmentId[]]),
});

/** A conta usa um segmento só; a troca, pedida pelo WhatsApp, é feita aqui. */
export async function setCompanySegment(input: z.input<typeof segmentSchema>): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para mudar uma empresa." };

  const parsed = segmentSchema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId, segment } = parsed.data;
  const saved = await admin.from("companies").update({ segment }).eq("id", companyId);
  if (saved.error) return { ok: false, error: FAILED };

  await mirrorCompany(parsed.data.companyId);
  revalidatePath("/admin/assinaturas");
  return { ok: true };
}
