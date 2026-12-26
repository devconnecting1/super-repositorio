import { z } from "zod";

import { sameSecret } from "@/lib/admin";
import { AsaasError, getPayment, type Payment } from "@/server/billing/asaas";
import { dataAdmin } from "@/server/client-project/data";
import { getCompanyAsaas } from "@/server/cobranca/conta";
import { applyPayment } from "@/server/cobranca/sync";

import { createHash } from "node:crypto";

const eventSchema = z.object({ event: z.string(), payment: z.object({ id: z.string().min(1) }).optional() });

/** Aviso do Asaas de uma empresa sobre um boleto dos clientes dela. A mensalidade do SIGRA usa outro endereço. */
export async function POST(request: Request, { params }: { params: Promise<{ empresa: string }> }) {
  const { empresa } = await params;
  const received = Response.json({ received: true });
  if (!z.uuid().safeParse(empresa).success) return new Response(null, { status: 404 });
  const admin = await dataAdmin(empresa);
  // Sem configuração, o erro faz o Asaas tentar de novo depois, em vez de o aviso se perder.
  if (!admin) return new Response(null, { status: 503 });

  const row = await admin.from("payment_accounts").select("webhook_token_hash").eq("company_id", empresa).maybeSingle();
  if (row.error) throw new Error(row.error.message);
  // Empresa que desligou a conta: nada a fazer, e um erro só travaria a fila de avisos dela no Asaas.
  if (!row.data) return received;
  const sent = createHash("sha256")
    .update(request.headers.get("asaas-access-token") ?? "")
    .digest("hex");
  if (!sameSecret(sent, row.data.webhook_token_hash)) return new Response(null, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success || !parsed.data.event.startsWith("PAYMENT_") || !parsed.data.payment) return received;

  const account = await getCompanyAsaas(empresa, admin);
  if (!account) return new Response(null, { status: 503 });

  // Em vez de confiar no corpo do aviso, pergunta ao Asaas como a cobrança está agora:
  // um aviso repetido ou fora de ordem não estraga nada.
  const paymentId = parsed.data.payment.id;
  let payment: Payment;
  try {
    payment = await getPayment(account, paymentId);
  } catch (error) {
    if (!(error instanceof AsaasError && error.status === 404)) throw error;
    return received;
  }
  // Cobranças criadas direto no Asaas, fora do SIGRA, não batem com nenhuma linha e são ignoradas.
  await applyPayment(admin, empresa, payment);
  return received;
}
