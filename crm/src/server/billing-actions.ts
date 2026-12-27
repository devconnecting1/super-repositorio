"use server";

import { revalidatePath } from "next/cache";

import { addDays, format, parseISO } from "date-fns";
import type Stripe from "stripe";
import { z } from "zod";

import { APP_CONFIG } from "@/config/app-config";
import { BILLING_PATH, type Trial } from "@/lib/billing";
import { CUSTOM_PLAN, PLANS, type Plan } from "@/lib/plans";
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { type BillingConfig, billingConfig } from "./billing/config";
import { syncInvoices } from "./billing/invoices";
import { isOwner } from "./billing/page-data";
import { seatsRefusal } from "./billing/plan";
import { getTrialState } from "./billing/state";
import { toCents } from "./billing/stripe";
import { adoptSubscription, ENDED } from "./billing/subscriptions";
import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const CLOSED = "A assinatura ainda não está aberta. Nada foi cobrado.";
const UNAVAILABLE = "Não consegui falar com o serviço de pagamento. Tente de novo em instantes.";

const subscribeSchema = z.object({
  phone: z
    .string()
    .transform((text) => text.replace(/\D/g, ""))
    .pipe(z.string().regex(/^(\d{10,11})?$/)),
  plan: z.enum(PLANS.map((plan) => plan.id)),
});

/** url: a página de pagamento da Stripe. Sem ela, a assinatura já existia. */
export type SubscribeResult = { ok: true; url?: string } | { ok: false; error: string };

/** O primeiro dia cobrado depois do teste grátis. A Stripe só aceita um fim de teste a mais de 48 horas. */
function trialEnd(trial: Trial | null) {
  if (!trial || trial.daysLeft < 0) return undefined;
  const firstDay = format(addDays(parseISO(trial.endsAt), 1), "yyyy-MM-dd");
  const afterTrial = Date.parse(`${firstDay}T12:00:00-03:00`);
  return Math.floor(Math.max(afterTrial, Date.now() + 49 * 3_600_000) / 1000);
}

/** O cliente da empresa na conta Stripe do SIGRA, criado na primeira vez. */
async function customerFor(
  admin: SupabaseAdmin,
  config: BillingConfig,
  companyId: string,
  stored: string | null,
  data: { name: string; email: string; phone: string },
) {
  if (stored) return stored;
  const customer = await config.stripe.customers.create(
    {
      name: data.name,
      email: data.email,
      phone: data.phone || undefined,
      preferred_locales: ["pt-BR"],
      metadata: { company_id: companyId },
    },
    { idempotencyKey: `sigra-cliente-${companyId}` },
  );
  const saved = await admin
    .from("subscriptions")
    .update({ stripe_customer_id: customer.id })
    .eq("company_id", companyId);
  if (saved.error) throw new Error(saved.error.message);
  return customer.id;
}

/** A página da Stripe onde a pessoa paga. Só uma fica aberta por vez, para dois pagamentos não passarem. */
async function checkout(
  config: BillingConfig,
  customerId: string,
  order: { companyId: string; price: number; plan: Pick<Plan, "id" | "name">; trial: Trial | null },
) {
  const { stripe } = config;
  const open = await stripe.checkout.sessions.list({ customer: customerId, status: "open" });
  for (const session of open.data) await stripe.checkout.sessions.expire(session.id);

  const name = `Mensalidade do SIGRA, plano ${order.plan.name}`;
  const metadata = { company_id: order.companyId, plan: order.plan.id };
  const back = new URL(BILLING_PATH, APP_CONFIG.url).href;
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "subscription",
    customer: customerId,
    client_reference_id: order.companyId,
    // O preço sai daqui: nada precisa ser criado antes no painel da Stripe.
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "brl",
          unit_amount: toCents(order.price),
          recurring: { interval: "month" },
          product_data: { name },
        },
      },
    ],
    metadata,
    subscription_data: { description: name, metadata, trial_end: trialEnd(order.trial) },
    // O boleto pede nome, endereço e CPF ou CNPJ, que ficam salvos para os próximos meses.
    customer_update: { name: "auto", address: "auto" },
    locale: "pt-BR",
    success_url: `${back}?pago=1`,
    cancel_url: back,
    integration_identifier: "sigra_mensalidade_hqzmwtvb",
  };
  return await stripe.checkout.sessions.create(params);
}

export async function subscribe(input: z.input<typeof subscribeSchema>): Promise<SubscribeResult> {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira o telefone com DDD." };

  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  const config = billingConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { ok: false, error: CLOSED };
  if (!(await isOwner(session))) return { ok: false, error: "Só o dono da conta pode assinar." };

  const { companyId, email, company } = session.account;
  const { phone, plan } = parsed.data;
  const { trial } = await getTrialState();

  // O preço sai daqui, nunca do navegador. Com valor combinado, é ele que vale.
  const agreed = await admin.from("agreed_prices").select("value").eq("company_id", companyId).maybeSingle();
  if (agreed.error) return { ok: false, error: UNAVAILABLE };
  const listed = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const chosen = agreed.data ? CUSTOM_PLAN : listed;
  const price = agreed.data?.value ?? listed.price;
  const refusal = await seatsRefusal(admin, companyId, chosen);
  if (refusal) return { ok: false, error: refusal };

  // Uma linha por empresa. Ela só vira assinatura quando a Stripe confirma o pagamento na página dela.
  const contracted = {
    value: price,
    contact_phone: phone,
    plan: chosen.id,
    seats: chosen.seats,
    storage_gb: chosen.storageGb,
    photos_per_record: chosen.photos,
  };
  try {
    const current = await admin
      .from("subscriptions")
      .select("stripe_customer_id, stripe_subscription_id")
      .eq("company_id", companyId)
      .maybeSingle();
    if (current.error) throw new Error(current.error.message);
    const { stripe_customer_id: customer = null, stripe_subscription_id: existing = null } = current.data ?? {};
    if (existing && !ENDED.has((await config.stripe.subscriptions.retrieve(existing)).status)) {
      await mirrorCompany(companyId);
      revalidatePath(BILLING_PATH);
      return { ok: true };
    }

    const saved = await admin
      .from("subscriptions")
      .upsert({ company_id: companyId, ...contracted, stripe_subscription_id: null });
    if (saved.error) throw new Error(saved.error.message);
    const customerId = await customerFor(admin, config, companyId, customer, { name: company, email, phone });
    // Um pagamento anterior que terminou e ainda não foi anotado vale: não se cria outra assinatura.
    if (await adoptSubscription(admin, config, companyId, customerId)) {
      revalidatePath(BILLING_PATH);
      return { ok: true };
    }

    const { url } = await checkout(config, customerId, { companyId, price, plan: chosen, trial });
    if (!url) throw new Error("a Stripe não devolveu a página de pagamento");
    return { ok: true, url };
  } catch (error) {
    reportWarning("assinatura: não consegui abrir o pagamento", error);
    return { ok: false, error: UNAVAILABLE };
  }
}

/** "Já paguei": pergunta à Stripe de novo, sem esperar o aviso automático. */
export async function refreshInvoices(): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  const config = billingConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { ok: false, error: CLOSED };

  const { data } = await session.supabase.from("subscriptions").select("stripe_subscription_id").maybeSingle();
  if (data?.stripe_subscription_id) {
    try {
      await syncInvoices(admin, config, session.account.companyId, data.stripe_subscription_id);
    } catch (error) {
      reportWarning("assinatura: não consegui atualizar as faturas", error);
      return { ok: false, error: UNAVAILABLE };
    }
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
