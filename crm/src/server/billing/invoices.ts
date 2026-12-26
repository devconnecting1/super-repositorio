// Copia para o banco a situação das faturas da mensalidade que estão na Stripe.
import { addDays, format, parseISO } from "date-fns";
import type Stripe from "stripe";

import type { SupabaseAdmin } from "@/lib/supabase/admin";

import { mirrorCompany } from "../client-project/mirror";
import type { BillingConfig } from "./config";
import { fromCents, stripeDay, stripeUrl } from "./stripe";

/** Quantos dias a pessoa tem para pagar quando a Stripe não dá vencimento (cobrança automática). */
const DAYS_TO_PAY = 3;

/** Rascunho ainda muda, e fatura de R$ 0 (começo do teste grátis) não é cobrança: não entram. */
export function isBillable(invoice: Stripe.Invoice) {
  return invoice.status !== "draft" && (invoice.amount_due > 0 || invoice.status === "void");
}

export function subscriptionOf(invoice: Stripe.Invoice) {
  const subscription = invoice.parent?.subscription_details?.subscription;
  return typeof subscription === "string" ? subscription : (subscription?.id ?? null);
}

function invoiceStatus(invoice: Stripe.Invoice) {
  if (invoice.status === "paid") return "paga";
  // "uncollectible" (dada como perdida) continua devida.
  return invoice.status === "void" ? "cancelada" : "pendente";
}

function dueDay(invoice: Stripe.Invoice) {
  if (invoice.due_date) return stripeDay(invoice.due_date);
  return format(addDays(parseISO(stripeDay(invoice.created)), DAYS_TO_PAY), "yyyy-MM-dd");
}

function toRow(companyId: string, invoice: Stripe.Invoice) {
  const status = invoiceStatus(invoice);
  const paidAt = invoice.status_transitions.paid_at;
  return {
    stripe_invoice_id: invoice.id,
    company_id: companyId,
    value: fromCents(invoice.amount_due),
    due_date: dueDay(invoice),
    status,
    paid_at: status === "paga" && paidAt ? stripeDay(paidAt) : null,
    invoice_url: stripeUrl(invoice.hosted_invoice_url),
    updated_at: new Date().toISOString(),
  } as const;
}

export async function saveInvoices(admin: SupabaseAdmin, companyId: string, invoices: Stripe.Invoice[]) {
  const rows = invoices.filter(isBillable).map((invoice) => toRow(companyId, invoice));
  if (rows.length === 0) return;
  const { error } = await admin.from("invoices").upsert(rows);
  if (error) throw new Error(error.message);
  await mirrorCompany(companyId);
}

export async function syncInvoices(
  admin: SupabaseAdmin,
  config: BillingConfig,
  companyId: string,
  subscriptionId: string,
) {
  const { data } = await config.stripe.invoices.list({ subscription: subscriptionId, limit: 100 });
  await saveInvoices(admin, companyId, data);
}
