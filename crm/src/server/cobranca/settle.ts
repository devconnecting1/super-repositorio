// "Marcar como paga" numa cobrança com link de pagamento: o dinheiro veio por fora da Stripe.
import { explainStripe, isMissing } from "@/server/billing/stripe";
import { reportWarning } from "@/server/errors/watch";
import type { Session } from "@/server/session";

import { getCompanyStripe } from "./conta";

/** Encerra a fatura na Stripe. Devolve a mensagem para a pessoa quando não deu, e nada é marcado. */
export async function settleOutsideStripe({ db, account }: Session, chargeId: string) {
  const charge = await db.from("charges").select("*").eq("id", chargeId).maybeSingle();
  const invoiceId = charge.data?.stripe_invoice_id;
  if (!invoiceId || charge.data?.paid_at) return null;

  // Sem a conta ligada não há o que encerrar: a baixa fica só no SIGRA.
  const stripe = await getCompanyStripe(account.companyId);
  if (!stripe) return null;
  try {
    const invoice = await stripe.client.invoices.retrieve(invoiceId);
    if (invoice.status === "open" || invoice.status === "uncollectible") {
      await stripe.client.invoices.pay(invoiceId, { paid_out_of_band: true });
    }
    return null;
  } catch (error) {
    // Fatura de outra conta, ou apagada lá: não há o que encerrar por aqui.
    if (isMissing(error)) return null;
    reportWarning("cobrança: não consegui dar baixa", error);
    return `A Stripe não encerrou o link, então nada foi marcado. ${explainStripe(error)}`;
  }
}
