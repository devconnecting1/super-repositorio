// O que a tela Assinatura mostra.

import { APP_CONFIG } from "@/config/app-config";
import type { Trial } from "@/lib/billing";
import { pixCode, pixTxid } from "@/lib/pix";
import { type AnyPlanId, findPlan, planName } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatCurrency } from "@/lib/utils";

import { getSession, type Session } from "../session";
import { sigraPix } from "./config";
import { getTrialState } from "./state";

export interface InvoiceItem {
  id: string;
  value: number;
  /** "2026-01-31" */
  due: string;
  status: "pendente" | "paga" | "cancelada";
}

/** O PIX de um pagamento: o código do QR e o nome que recebe. */
export interface PixCharge {
  value: number;
  code: string;
  holder: string;
  /** Abre o WhatsApp do SIGRA com o aviso de que pagou. */
  notice: string;
}

export interface OpenInvoice extends InvoiceItem {
  pix: PixCharge;
}

export interface PendingRequest extends PixCharge {
  plan: AnyPlanId | null;
}

export type BillingPage =
  | { state: "demo" }
  | { state: "closed" }
  /** agreed: valor combinado com a empresa (plano Empresarial). pending: pedido feito, à espera do PIX. */
  | { state: "new"; isOwner: boolean; agreed: number | null; trial: Trial | null; pending: PendingRequest | null }
  | { state: "active"; plan: string | null; open: OpenInvoice | null; history: InvoiceItem[] };

export async function isOwner({ supabase, account }: Session) {
  const { data } = await supabase.from("company_members").select("role").eq("user_id", account.userId).maybeSingle();
  return data?.role === "owner";
}

/** O aviso que a pessoa manda pelo próprio WhatsApp, para o pagamento ser conferido. */
function notice(company: string, value: number) {
  const text = `Olá! Paguei por PIX a mensalidade do SIGRA de ${company}, de ${formatCurrency(value)}.`;
  return `${APP_CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
}

export async function getBillingPage(): Promise<BillingPage> {
  const session = await getSession();
  if (!session) return { state: "demo" };

  const sigra = await sigraPix();
  if (!sigra || !createAdminClient()) return { state: "closed" };

  const [subscription, agreedPrice] = await Promise.all([
    session.supabase.from("subscriptions").select("value, plan, active_since, ended_at").maybeSingle(),
    session.supabase.from("agreed_prices").select("value").maybeSingle(),
  ]);
  const failed = subscription.error ?? agreedPrice.error;
  if (failed) throw new Error(failed.message);

  const agreed = agreedPrice.data?.value ?? null;
  const { company, companyId } = session.account;
  const pix = (value: number, txid: string): PixCharge => ({
    value,
    code: pixCode(sigra, value, txid),
    holder: sigra.holder,
    notice: notice(company, value),
  });

  const row = subscription.data;
  if (!row?.active_since) {
    const [owner, { trial }] = await Promise.all([isOwner(session), getTrialState()]);
    const pending =
      row && !row.ended_at ? { ...pix(row.value, pixTxid("SIG", companyId)), plan: row.plan ?? null } : null;
    return { state: "new", isOwner: owner, agreed, trial, pending };
  }

  const result = await session.supabase.from("invoices").select("*").order("due_date", { ascending: false });
  if (result.error) throw new Error(result.error.message);

  const history = result.data.map((item) => ({
    id: item.id,
    value: item.value,
    due: item.due_date,
    status: item.status,
  }));
  // A mais antiga em aberto é a que precisa ser paga primeiro.
  const oldest = history.findLast((invoice) => invoice.status === "pendente");
  const open = oldest ? { ...oldest, pix: pix(oldest.value, pixTxid("SIG", oldest.id)) } : null;

  // Vale o plano contratado; sem ele, o do valor da fatura mais nova.
  const billed = history.find((invoice) => invoice.status !== "cancelada")?.value ?? row.value;
  const plan = findPlan(row.plan)?.name ?? planName(billed, agreed);

  return { state: "active", plan, open, history };
}
