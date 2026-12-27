// A assinatura de cada empresa na Stripe: achar a que está de pé, mudar o valor, encerrar e esquecer a que
// nunca foi paga.
import type Stripe from "stripe";

import { todayInBrazil } from "@/lib/brazil-date";
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import { mirrorCompany } from "../client-project/mirror";
import type { BillingConfig } from "./config";
import { isMissing, stripeDay, toCents } from "./stripe";

/** Depois destes dois, a assinatura não cobra nunca mais. */
export const ENDED: ReadonlySet<Stripe.Subscription.Status> = new Set(["canceled", "incomplete_expired"]);

/** A assinatura de pé de um cliente, se houver: de um pagamento que terminou e ainda não foi anotado. */
export async function openSubscription(config: BillingConfig, customerId: string) {
  const { data } = await config.stripe.subscriptions.list({ customer: customerId, status: "all", limit: 20 });
  return data.find((subscription) => !ENDED.has(subscription.status)) ?? null;
}

/** Anota no banco a assinatura que a Stripe já tem para a empresa. Devolve o id, ou null se não há. */
export async function adoptSubscription(
  admin: SupabaseAdmin,
  config: BillingConfig,
  companyId: string,
  customerId: string,
) {
  const found = await openSubscription(config, customerId);
  if (!found) return null;
  const saved = await admin
    .from("subscriptions")
    .update({ stripe_subscription_id: found.id, stripe_customer_id: customerId })
    .eq("company_id", companyId);
  if (saved.error) throw new Error(saved.error.message);
  await mirrorCompany(companyId);
  return found.id;
}

/**
 * Muda o valor de quem já assina, a partir da próxima fatura (a que está em aberto continua no valor antigo).
 * O produto novo leva o nome do plano, que é o que aparece na fatura.
 */
export async function changePrice(config: BillingConfig, subscriptionId: string, value: number, name: string) {
  const { stripe } = config;
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const [item] = subscription.items.data;
  if (!item) throw new Error("assinatura sem item na Stripe");
  const product = await stripe.products.create({ name });
  const price = {
    currency: "brl",
    product: product.id,
    unit_amount: toCents(value),
    recurring: { interval: "month" as const },
  };
  const updated = await stripe.subscriptions.update(subscriptionId, {
    items: [{ id: item.id, price_data: price }],
    description: name,
    proration_behavior: "none",
  });
  if (updated.items.data[0]?.price.unit_amount !== toCents(value)) {
    throw new Error("a Stripe não mudou o valor da assinatura");
  }
}

/**
 * Encerra tudo o que cobraria um cliente. Sem atraso, a fatura ainda por vencer é anulada. Com fatura vencida,
 * só param as novas: a dívida continua registrada na Stripe.
 */
export async function closeBilling(config: BillingConfig, customerId: string) {
  const { stripe } = config;
  try {
    const sessions = await stripe.checkout.sessions.list({ customer: customerId, status: "open" });
    for (const session of sessions.data) await stripe.checkout.sessions.expire(session.id);

    const { data } = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 });
    for (const subscription of data.filter((item) => !ENDED.has(item.status))) {
      const open = await stripe.invoices.list({ subscription: subscription.id, status: "open", limit: 100 });
      const today = todayInBrazil();
      const late = open.data.some((invoice) => stripeDay(invoice.due_date ?? invoice.created) < today);
      await stripe.subscriptions.cancel(subscription.id);
      if (late) continue;
      for (const invoice of open.data) await stripe.invoices.voidInvoice(invoice.id);
    }
  } catch (error) {
    if (!isMissing(error)) throw error;
  }
}

/**
 * Uma assinatura que morreu sem nunca ter sido paga (o boleto do primeiro mês venceu, por exemplo) sai do
 * banco: a empresa volta a ser como antes de assinar.
 */
export async function forgetUnpaid(admin: SupabaseAdmin, subscription: Stripe.Subscription) {
  if (!ENDED.has(subscription.status)) return;
  const row = await admin
    .from("subscriptions")
    .select("company_id")
    .eq("stripe_subscription_id", subscription.id)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  if (!row.data) return;
  const companyId = row.data.company_id;

  const paid = await admin.from("invoices").select("status").eq("company_id", companyId).eq("status", "paga").limit(1);
  if (paid.error) throw new Error(paid.error.message);
  // Quem já pagou e depois cancelou continua registrado, como antes.
  if (paid.data.length > 0) return;

  const canceled = await admin
    .from("invoices")
    .update({ status: "cancelada" })
    .eq("company_id", companyId)
    .eq("status", "pendente");
  if (canceled.error) throw new Error(canceled.error.message);
  const cleared = await admin
    .from("subscriptions")
    .update({ stripe_subscription_id: null })
    .eq("company_id", companyId);
  if (cleared.error) throw new Error(cleared.error.message);
  await mirrorCompany(companyId);
}
