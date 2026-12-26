"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { BILLING_PATH, firstDueDate } from "@/lib/billing";
import { todayInBrazil } from "@/lib/brazil-date";
import { CUSTOM_PLAN, PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import {
  AsaasError,
  createCustomer,
  createSubscription,
  findSubscription,
  updateSubscriptionValue,
} from "./billing/asaas";
import { billingConfig } from "./billing/config";
import { syncInvoices } from "./billing/invoices";
import { isOwner } from "./billing/page-data";
import { seatsRefusal } from "./billing/plan";
import { getTrialState } from "./billing/state";
import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const CLOSED = "A assinatura ainda não está aberta. Nada foi cobrado.";
const UNAVAILABLE = "Não consegui falar com o serviço de pagamento. Tente de novo em instantes.";

const subscribeSchema = z.object({
  name: z.string().trim().min(3).max(120),
  // CPF (11 números) ou CNPJ (14, que desde 2026 pode ter letras). Quem confere os dígitos é o Asaas.
  document: z
    .string()
    .transform((text) => text.replace(/[.\-/\s]/g, "").toUpperCase())
    .pipe(z.string().regex(/^(\d{11}|[0-9A-Z]{12}\d{2})$/)),
  phone: z
    .string()
    .transform((text) => text.replace(/\D/g, ""))
    .pipe(z.string().regex(/^(\d{10,11})?$/)),
  plan: z.enum(PLANS.map((plan) => plan.id)),
});

/** A recusa do Asaas (CPF inválido, por exemplo) vem em português e ajuda; o resto é genérico. */
function explain(error: unknown) {
  return error instanceof AsaasError && error.status === 400 ? error.message : UNAVAILABLE;
}

export async function subscribe(input: z.input<typeof subscribeSchema>): Promise<SaveResult> {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira o nome, o CPF ou CNPJ e o telefone com DDD." };

  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  const config = billingConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { ok: false, error: CLOSED };
  if (!(await isOwner(session))) return { ok: false, error: "Só o dono da conta pode assinar." };

  const { companyId, email } = session.account;
  const { name, document, phone, plan } = parsed.data;
  // Lido antes: depois que a assinatura é gravada, o teste deixa de aparecer.
  const { trial } = await getTrialState();

  // O preço sai daqui, nunca do navegador. Com valor combinado, é ele que vale.
  const agreed = await admin.from("agreed_prices").select("value").eq("company_id", companyId).maybeSingle();
  if (agreed.error) return { ok: false, error: UNAVAILABLE };
  const listed = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const chosen = agreed.data ? CUSTOM_PLAN : listed;
  const price = agreed.data?.value ?? listed.price;
  const description = `Mensalidade do SIGRA, plano ${chosen.name}`;
  const refusal = await seatsRefusal(admin, companyId, chosen);
  if (refusal) return { ok: false, error: refusal };

  // Uma linha por empresa antes de falar com o Asaas: dois cliques não viram duas assinaturas.
  const contracted = {
    plan: chosen.id,
    seats: chosen.seats,
    storage_gb: chosen.storageGb,
    photos_per_record: chosen.photos,
  };
  const claim = await admin
    .from("subscriptions")
    .insert({ company_id: companyId, value: price, contact_phone: phone, ...contracted });
  if (claim.error) {
    if (claim.error.code !== "23505") return { ok: false, error: UNAVAILABLE };
    const current = await admin
      .from("subscriptions")
      .select("asaas_subscription_id, created_at")
      .eq("company_id", companyId)
      .single();
    if (current.error) return { ok: false, error: UNAVAILABLE };
    if (current.data.asaas_subscription_id) {
      await mirrorCompany(companyId);
      revalidatePath(BILLING_PATH);
      return { ok: true };
    }
    // Menos de 2 minutos: outro clique ainda está criando. Mais que isso, a tentativa parou no meio.
    if (Date.now() - Date.parse(current.data.created_at) < 120_000) {
      return { ok: false, error: "A assinatura está sendo criada. Espere um minuto e atualize a página." };
    }
  }

  try {
    // Se uma tentativa anterior chegou ao Asaas e parou depois, a assinatura dela é reaproveitada.
    let subscription = await findSubscription(config, companyId);
    if (!subscription) {
      const mobilePhone = phone || undefined;
      const customer = { name, cpfCnpj: document, email, mobilePhone, externalReference: companyId };
      const { id } = await createCustomer(config, customer);
      // O primeiro vencimento dá tempo de pagar e não cai dentro do teste grátis.
      const nextDueDate = firstDueDate(todayInBrazil(), trial);
      const order = { customer: id, value: price, nextDueDate, externalReference: companyId, description };
      subscription = await createSubscription(config, order);
    } else if (subscription.value !== price) {
      // A tentativa anterior era de outro plano: a assinatura passa para o que foi escolhido agora.
      subscription = await updateSubscriptionValue(config, subscription.id, price, description);
      if (subscription.value !== price) throw new Error("o Asaas não mudou o valor da assinatura");
    }

    const saved = await admin
      .from("subscriptions")
      .update({
        asaas_customer_id: subscription.customer,
        asaas_subscription_id: subscription.id,
        value: subscription.value,
        contact_phone: phone,
        ...contracted,
      })
      .eq("company_id", companyId);
    if (saved.error) throw new Error(saved.error.message);
  } catch (error) {
    reportWarning("assinatura: não consegui criar", error);
    // Sem assinatura gravada, a linha sai para a pessoa poder tentar de novo.
    await admin.from("subscriptions").delete().eq("company_id", companyId).is("asaas_subscription_id", null);
    return { ok: false, error: explain(error) };
  }

  // A tela recarrega e busca a primeira fatura.
  await mirrorCompany(companyId);
  revalidatePath(BILLING_PATH);
  return { ok: true };
}

/** "Já paguei": pergunta ao Asaas de novo, sem esperar o aviso automático. */
export async function refreshInvoices(): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  const config = billingConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { ok: false, error: CLOSED };

  const { data } = await session.supabase.from("subscriptions").select("asaas_subscription_id").maybeSingle();
  if (data?.asaas_subscription_id) {
    try {
      await syncInvoices(admin, config, session.account.companyId, data.asaas_subscription_id);
    } catch (error) {
      reportWarning("assinatura: não consegui atualizar as faturas", error);
      return { ok: false, error: UNAVAILABLE };
    }
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
