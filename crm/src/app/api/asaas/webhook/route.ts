import { after } from "next/server";

import { z } from "zod";

import { sameSecret } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { AsaasError, getPayment, type Payment } from "@/server/billing/asaas";
import { billingConfig } from "@/server/billing/config";
import { PAID, saveInvoices } from "@/server/billing/invoices";
import { mirrorCompany } from "@/server/client-project/mirror";
import { provisionUntilReady } from "@/server/provision/run";

// Dá tempo de o projeto de um cliente novo subir depois da resposta.
export const maxDuration = 300;

const eventSchema = z.object({ event: z.string(), payment: z.object({ id: z.string().min(1) }).optional() });

/** Aviso do Asaas de que uma cobrança mudou. O token é o mesmo cadastrado no webhook, no painel do Asaas. */
export async function POST(request: Request) {
  const token = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  const config = billingConfig();
  const admin = createAdminClient();
  // Sem configuração, o erro faz o Asaas tentar de novo depois, em vez de o aviso se perder.
  if (!token || !config || !admin) return new Response(null, { status: 503 });
  if (!sameSecret(request.headers.get("asaas-access-token") ?? "", token)) return new Response(null, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  const received = Response.json({ received: true });
  if (!parsed.success || !parsed.data.event.startsWith("PAYMENT_") || !parsed.data.payment) return received;

  // Em vez de confiar no corpo do aviso, pergunta ao Asaas como a cobrança está agora:
  // um aviso repetido ou fora de ordem não estraga nada.
  const paymentId = parsed.data.payment.id;
  let payment: Payment;
  try {
    payment = await getPayment(config, paymentId);
  } catch (error) {
    if (!(error instanceof AsaasError && error.status === 404)) throw error;
    // Cobrança que não existe mais deixa de contar como atraso.
    const gone = await admin
      .from("invoices")
      .update({ status: "cancelada" })
      .eq("asaas_payment_id", paymentId)
      .select("company_id");
    if (gone.error) throw new Error(gone.error.message);
    for (const row of gone.data) await mirrorCompany(row.company_id);
    return received;
  }
  if (!payment.subscription) return received;

  const subscription = await admin
    .from("subscriptions")
    .select("company_id")
    .eq("asaas_subscription_id", payment.subscription)
    .maybeSingle();
  if (subscription.error) throw new Error(subscription.error.message);
  // Cobranças criadas direto no Asaas, fora do SIGRA, são ignoradas.
  if (subscription.data) {
    await saveInvoices(admin, subscription.data.company_id, [payment]);
    // A fatura paga já pôs a empresa na fila (banco); aqui o projeto dela é criado, se isso estiver ligado.
    if (PAID.has(payment.status)) after(() => provisionUntilReady());
  }
  return received;
}
