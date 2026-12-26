// "Marcar como paga" numa cobrança com boleto: o pagamento veio por fora do Asaas.

import { todayInBrazil } from "@/lib/brazil-date";
import { AsaasError } from "@/server/billing/asaas";
import { reportWarning } from "@/server/errors/watch";
import type { Session } from "@/server/session";

import { explainAsaas, receiveInCash } from "./asaas";
import { getCompanyAsaas } from "./conta";

/** Encerra o boleto no Asaas. Devolve a mensagem para a pessoa quando não deu, e nada é marcado. */
export async function settleOutsideAsaas({ supabase, account }: Session, chargeId: string) {
  const charge = await supabase.from("charges").select("*").eq("id", chargeId).maybeSingle();
  const paymentId = charge.data?.asaas_payment_id;
  if (!paymentId || charge.data?.paid_at) return null;

  // Sem a conta ligada não há o que encerrar: a baixa fica só no SIGRA.
  const asaas = await getCompanyAsaas(account.companyId);
  if (!asaas) return null;
  try {
    await receiveInCash(asaas, paymentId, charge.data?.value ?? 0, todayInBrazil());
    return null;
  } catch (error) {
    // Boleto de outra conta do Asaas, ou apagado lá: não há o que encerrar por aqui.
    if (error instanceof AsaasError && error.status === 404) return null;
    reportWarning("cobrança: não consegui dar baixa", error);
    return `O Asaas não deu baixa no boleto, então nada foi marcado. ${explainAsaas(error)}`;
  }
}
