// Copia para a cobrança do SIGRA o que aconteceu com ela na Stripe da empresa (baixa automática).
import type Stripe from "stripe";

import type { SupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";

type ChargeChange = Database["public"]["Tables"]["charges"]["Update"];

function changes(admin: SupabaseAdmin, companyId: string, invoiceId: string) {
  return (values: ChargeChange) =>
    admin.from("charges").update(values).eq("company_id", companyId).eq("stripe_invoice_id", invoiceId);
}

function check(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}

/** A fatura estornada continua "paga" na Stripe: sem isto, o próximo aviso dela fecharia a cobrança de novo. */
const NOT_REVERSED = "gateway_status.is.null,gateway_status.neq.estornada";

export async function applyInvoice(admin: SupabaseAdmin, companyId: string, invoice: Stripe.Invoice) {
  const update = changes(admin, companyId, invoice.id);

  if (invoice.status === "void") {
    // Anulada na Stripe: a cobrança continua no SIGRA e dá para gerar outro link.
    return check(await update({ stripe_invoice_id: null, payment_url: "", gateway_status: null }));
  }

  if (invoice.status === "paid") {
    const paidOn = invoice.status_transitions.paid_at;
    const paidAt = new Date(paidOn ? paidOn * 1000 : Date.now()).toISOString();
    // Só dá baixa em quem estava em aberto: a baixa feita à mão continua como está.
    check(await update({ paid_at: paidAt, paid_via: "stripe" }).is("paid_at", null).or(NOT_REVERSED));
    return check(await update({ gateway_status: "paga" }).or(NOT_REVERSED));
  }

  // Em aberto ou dada como perdida: reabre só o que a própria Stripe tinha fechado.
  check(await update({ paid_at: null, paid_via: null }).eq("paid_via", "stripe"));
  return check(await update({ gateway_status: "aberta" }).or(NOT_REVERSED));
}

/** Estorno ou contestação: o dinheiro voltou (ou pode voltar), então a cobrança deixa de estar paga. */
export async function reverseInvoice(admin: SupabaseAdmin, companyId: string, invoiceId: string) {
  const update = changes(admin, companyId, invoiceId);
  check(await update({ paid_at: null, paid_via: null }).eq("paid_via", "stripe"));
  return check(await update({ gateway_status: "estornada" }));
}

/** Contestação vencida pela empresa: a cobrança volta a estar paga. */
export async function restoreInvoice(admin: SupabaseAdmin, companyId: string, invoiceId: string) {
  const update = changes(admin, companyId, invoiceId);
  check(await update({ paid_at: new Date().toISOString(), paid_via: "stripe" }).is("paid_at", null));
  return check(await update({ gateway_status: "paga" }));
}
