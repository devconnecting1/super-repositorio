// Copia para a cobrança do SIGRA o que aconteceu com o boleto no Asaas da empresa (baixa automática).
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import type { Payment } from "@/server/billing/asaas";
import { CANCELED, PAID } from "@/server/billing/invoices";

/** Contestação no cartão: o dinheiro pode voltar, então a cobrança deixa de estar paga. */
const DISPUTED = new Set(["CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE", "AWAITING_CHARGEBACK_REVERSAL"]);

type ChargeChange = Database["public"]["Tables"]["charges"]["Update"];

export async function applyPayment(admin: SupabaseAdmin, companyId: string, payment: Payment) {
  const update = (values: ChargeChange) =>
    admin.from("charges").update(values).eq("company_id", companyId).eq("asaas_payment_id", payment.id);

  if (payment.deleted) {
    // Boleto apagado no Asaas: a cobrança continua no SIGRA e dá para gerar outro.
    return check(await update({ asaas_payment_id: null, payment_url: "", gateway_status: null }));
  }

  if (PAID.has(payment.status)) {
    const paidOn = payment.clientPaymentDate ?? payment.paymentDate;
    const paidAt = paidOn ? new Date(`${paidOn}T12:00:00-03:00`).toISOString() : new Date().toISOString();
    // Só dá baixa em quem estava em aberto: a baixa feita à mão continua como está.
    check(await update({ paid_at: paidAt, paid_via: "asaas" }).is("paid_at", null));
    return check(await update({ gateway_status: "paga" }));
  }

  // Estorno, contestação ou pagamento desfeito: reabre só o que o próprio Asaas tinha fechado.
  check(await update({ paid_at: null, paid_via: null }).eq("paid_via", "asaas"));
  const reversed = CANCELED.has(payment.status) || DISPUTED.has(payment.status);
  return check(await update({ gateway_status: reversed ? "estornada" : "aberta" }));
}

function check(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}
