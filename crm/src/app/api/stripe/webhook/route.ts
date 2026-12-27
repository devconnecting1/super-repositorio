import { after } from "next/server";

import type Stripe from "stripe";

import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";
import { type BillingConfig, billingConfig } from "@/server/billing/config";
import { saveInvoices, subscriptionOf, syncInvoices } from "@/server/billing/invoices";
import { isMissing } from "@/server/billing/stripe";
import { forgetUnpaid } from "@/server/billing/subscriptions";
import { mirrorCompany } from "@/server/client-project/mirror";
import { provisionUntilReady } from "@/server/provision/run";

// Dá tempo de o projeto de um cliente novo subir depois da resposta.
export const maxDuration = 300;

const id = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : value?.id);

/** A empresa de uma assinatura: pela linha do banco; antes dela existir, pelo que o SIGRA anotou na Stripe. */
async function companyOf(admin: SupabaseAdmin, subscriptionId: string, noted: string | undefined) {
  const found = await admin
    .from("subscriptions")
    .select("company_id")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();
  if (found.error) throw new Error(found.error.message);
  if (found.data) return found.data.company_id;
  if (!noted) return null;
  // Só preenche uma empresa que ainda não tem assinatura, para um aviso antigo não trocar a atual.
  const claimed = await admin
    .from("subscriptions")
    .update({ stripe_subscription_id: subscriptionId })
    .eq("company_id", noted)
    .is("stripe_subscription_id", null)
    .select("company_id");
  if (claimed.error) throw new Error(claimed.error.message);
  return claimed.data[0]?.company_id ?? null;
}

async function onInvoice(admin: SupabaseAdmin, config: BillingConfig, invoiceId: string) {
  // Em vez de confiar no corpo do aviso, pergunta à Stripe como a fatura está agora:
  // um aviso repetido ou fora de ordem não estraga nada.
  const invoice = await config.stripe.invoices.retrieve(invoiceId);
  const subscriptionId = subscriptionOf(invoice);
  if (!subscriptionId) return;
  const noted = invoice.parent?.subscription_details?.metadata?.company_id;
  const companyId = await companyOf(admin, subscriptionId, noted);
  // Cobranças criadas direto na Stripe, fora do SIGRA, são ignoradas.
  if (!companyId) return;
  await saveInvoices(admin, companyId, [invoice]);
  // A fatura paga já pôs a empresa na fila (banco); aqui o projeto dela é criado, se isso estiver ligado.
  if (invoice.status === "paid") after(() => provisionUntilReady());
}

async function onCheckout(admin: SupabaseAdmin, config: BillingConfig, session: Stripe.Checkout.Session) {
  const subscriptionId = id(session.subscription);
  const companyId = session.client_reference_id;
  if (session.mode !== "subscription" || !subscriptionId || !companyId) return;
  const saved = await admin
    .from("subscriptions")
    .update({ stripe_subscription_id: subscriptionId, stripe_customer_id: id(session.customer) })
    .eq("company_id", companyId)
    .select("company_id");
  if (saved.error) throw new Error(saved.error.message);
  if (saved.data.length === 0) return;
  await mirrorCompany(companyId);
  await syncInvoices(admin, config, companyId, subscriptionId);
  if (session.payment_status === "paid") after(() => provisionUntilReady());
}

async function handle(admin: SupabaseAdmin, config: BillingConfig, event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
      return onCheckout(admin, config, event.data.object);
    case "invoice.finalized":
    case "invoice.paid":
    case "invoice.payment_failed":
    case "invoice.voided":
    case "invoice.marked_uncollectible":
      return event.data.object.id ? onInvoice(admin, config, event.data.object.id) : undefined;
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return forgetUnpaid(admin, event.data.object);
  }
}

/** Aviso da Stripe de que a mensalidade de alguém mudou. A assinatura do aviso é conferida antes. */
export async function POST(request: Request) {
  const config = billingConfig();
  const admin = createAdminClient();
  // Sem configuração, o erro faz a Stripe tentar de novo depois, em vez de o aviso se perder.
  if (!config || !admin) return new Response(null, { status: 503 });

  let event: Stripe.Event;
  try {
    const signature = request.headers.get("stripe-signature") ?? "";
    event = config.stripe.webhooks.constructEvent(await request.text(), signature, config.webhookSecret);
  } catch {
    return new Response(null, { status: 401 });
  }

  try {
    await handle(admin, config, event);
  } catch (error) {
    // Apagado na Stripe: não há o que anotar, e repetir o aviso não ajuda.
    if (!isMissing(error)) throw error;
  }
  return Response.json({ received: true });
}
