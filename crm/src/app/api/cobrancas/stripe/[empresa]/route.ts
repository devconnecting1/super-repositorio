import type Stripe from "stripe";
import { z } from "zod";

import { open } from "@/lib/cofre";
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import { isMissing } from "@/server/billing/stripe";
import { dataAdmin } from "@/server/client-project/data";
import { getCompanyStripe } from "@/server/cobranca/conta";
import { applyInvoice, restoreInvoice, reverseInvoice } from "@/server/cobranca/sync";

/** A fatura de um pagamento, para estorno e contestação, que a Stripe avisa pelo pagamento. */
async function invoiceOf(client: Stripe, paymentIntent: string | Stripe.PaymentIntent | null) {
  const id = typeof paymentIntent === "string" ? paymentIntent : paymentIntent?.id;
  if (!id) return null;
  const { data } = await client.invoicePayments.list({ payment: { type: "payment_intent", payment_intent: id } });
  const invoice = data[0]?.invoice;
  return typeof invoice === "string" ? invoice : (invoice?.id ?? null);
}

async function handle(admin: SupabaseAdmin, client: Stripe, companyId: string, event: Stripe.Event) {
  switch (event.type) {
    case "invoice.paid":
    case "invoice.voided":
    case "invoice.marked_uncollectible":
    case "invoice.updated": {
      // Em vez de confiar no corpo do aviso, pergunta à Stripe como a fatura está agora:
      // um aviso repetido ou fora de ordem não estraga nada.
      const invoiceId = event.data.object.id;
      if (!invoiceId) return;
      // Faturas criadas direto na Stripe, fora do SIGRA, não batem com nenhuma linha e são ignoradas.
      return applyInvoice(admin, companyId, await client.invoices.retrieve(invoiceId));
    }
    case "charge.refunded": {
      // Estorno de uma parte: a cobrança continua paga.
      if (!event.data.object.refunded) return;
      const invoiceId = await invoiceOf(client, event.data.object.payment_intent);
      return invoiceId ? reverseInvoice(admin, companyId, invoiceId) : undefined;
    }
    case "charge.dispute.created":
    case "charge.dispute.closed": {
      const dispute = event.data.object;
      const invoiceId = await invoiceOf(client, dispute.payment_intent);
      if (!invoiceId) return;
      if (event.type === "charge.dispute.created") return reverseInvoice(admin, companyId, invoiceId);
      return dispute.status === "won" ? restoreInvoice(admin, companyId, invoiceId) : undefined;
    }
  }
}

/** Aviso da Stripe de uma empresa sobre uma cobrança dos clientes dela. A mensalidade usa outro endereço. */
export async function POST(request: Request, { params }: { params: Promise<{ empresa: string }> }) {
  const { empresa } = await params;
  const received = Response.json({ received: true });
  if (!z.uuid().safeParse(empresa).success) return new Response(null, { status: 404 });
  const admin = await dataAdmin(empresa);
  // Sem configuração, o erro faz a Stripe tentar de novo depois, em vez de o aviso se perder.
  if (!admin) return new Response(null, { status: 503 });

  const row = await admin
    .from("payment_accounts")
    .select("webhook_secret_cipher")
    .eq("company_id", empresa)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  // Empresa que desligou a conta: nada a fazer, e um erro só faria a Stripe desativar o aviso.
  if (!row.data) return received;
  const secret = open(row.data.webhook_secret_cipher, empresa, "aviso-stripe");
  const account = await getCompanyStripe(empresa, admin);
  if (!secret || !account) return new Response(null, { status: 503 });

  let event: Stripe.Event;
  try {
    const signature = request.headers.get("stripe-signature") ?? "";
    event = account.client.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response(null, { status: 401 });
  }

  try {
    await handle(admin, account.client, empresa, event);
  } catch (error) {
    // Apagado na Stripe: não há o que anotar, e repetir o aviso não ajuda.
    if (!isMissing(error)) throw error;
  }
  return received;
}
