// Copia para o banco a situação das faturas que estão no Asaas.
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import { mirrorCompany } from "../client-project/mirror";
import { listPayments, type Payment } from "./asaas";
import type { BillingConfig } from "./config";

export const PAID = new Set(["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH", "DUNNING_RECEIVED"]);
export const CANCELED = new Set(["REFUNDED", "REFUND_REQUESTED", "REFUND_IN_PROGRESS"]);

function invoiceStatus(payment: Payment) {
  if (payment.deleted || CANCELED.has(payment.status)) return "cancelada";
  return PAID.has(payment.status) ? "paga" : "pendente";
}

/** Só guarda endereço https do próprio Asaas, que é o que a tela vai abrir. */
export function asaasUrl(url: string | null | undefined) {
  if (!url || !URL.canParse(url)) return "";
  const { protocol, hostname, href } = new URL(url);
  return protocol === "https:" && /(^|\.)asaas\.com$/.test(hostname) ? href : "";
}

function toRow(companyId: string, payment: Payment) {
  const status = invoiceStatus(payment);
  return {
    asaas_payment_id: payment.id,
    company_id: companyId,
    value: payment.value,
    due_date: payment.dueDate,
    status,
    paid_at: status === "paga" ? (payment.clientPaymentDate ?? payment.paymentDate ?? null) : null,
    invoice_url: asaasUrl(payment.invoiceUrl),
    boleto_url: asaasUrl(payment.bankSlipUrl),
    updated_at: new Date().toISOString(),
  } as const;
}

export async function saveInvoices(admin: SupabaseAdmin, companyId: string, payments: Payment[]) {
  if (payments.length === 0) return;
  const { error } = await admin.from("invoices").upsert(payments.map((payment) => toRow(companyId, payment)));
  if (error) throw new Error(error.message);
  await mirrorCompany(companyId);
}

export async function syncInvoices(
  admin: SupabaseAdmin,
  config: BillingConfig,
  companyId: string,
  subscriptionId: string,
) {
  const payments = await listPayments(config, subscriptionId);
  await saveInvoices(admin, companyId, payments);

  // Cobrança apagada no Asaas some da lista: aqui ela deixa de contar como atraso.
  let stale = admin
    .from("invoices")
    .update({ status: "cancelada" })
    .eq("company_id", companyId)
    .eq("status", "pendente");
  if (payments.length > 0) {
    stale = stale.not("asaas_payment_id", "in", `(${payments.map((payment) => payment.id).join(",")})`);
  }
  const { error } = await stale;
  if (error) throw new Error(error.message);
  await mirrorCompany(companyId);
}
