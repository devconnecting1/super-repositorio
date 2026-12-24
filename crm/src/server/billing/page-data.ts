// O que a tela Assinatura mostra.
import { isClientPath } from "@/lib/access";
import type { Trial } from "@/lib/billing";
import { findPlan, planName } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

import { getSession, type Session } from "../session";
import { getBoletoLine, getPixQrCode } from "./asaas";
import { type BillingConfig, billingConfig } from "./config";
import { syncInvoices } from "./invoices";
import { getTrialState } from "./state";

export interface InvoiceItem {
  id: string;
  value: number;
  /** "2026-01-31" */
  due: string;
  status: "pendente" | "paga" | "cancelada";
}

export interface OpenInvoice extends InvoiceItem {
  pix: { image: string; code: string } | null;
  boleto: { line: string; url: string } | null;
  cardUrl: string;
}

export type BillingPage =
  | { state: "demo" }
  | { state: "closed" }
  /** agreed: valor combinado com a empresa (plano Empresarial), quando houver. trial: o teste grátis, se houver. */
  | {
      state: "new";
      company: string;
      isOwner: boolean;
      agreed: number | null;
      /** O segmento não tem a tela Cobranças: Pix, boleto e nota não mudam nada para esta empresa. */
      noCharges: boolean;
      test: boolean;
      trial: Trial | null;
    }
  | { state: "active"; plan: string | null; test: boolean; open: OpenInvoice | null; history: InvoiceItem[] };

export async function isOwner({ supabase, account }: Session) {
  const { data } = await supabase.from("company_members").select("role").eq("user_id", account.userId).maybeSingle();
  return data?.role === "owner";
}

async function paymentDetails(config: BillingConfig, paymentId: string, boletoUrl: string) {
  // Cada meio falha sozinho: sem chave Pix no Asaas, por exemplo, o boleto continua aparecendo.
  const [pix, boleto] = await Promise.all([
    getPixQrCode(config, paymentId).catch(() => null),
    getBoletoLine(config, paymentId).catch(() => null),
  ]);
  return {
    pix: pix && { image: pix.encodedImage, code: pix.payload },
    boleto: boleto && { line: boleto.identificationField, url: boletoUrl },
  };
}

export async function getBillingPage(): Promise<BillingPage> {
  const session = await getSession();
  if (!session) return { state: "demo" };

  const config = billingConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { state: "closed" };

  const [subscription, agreedPrice] = await Promise.all([
    session.supabase.from("subscriptions").select("asaas_subscription_id, value, plan").maybeSingle(),
    session.supabase.from("agreed_prices").select("value").maybeSingle(),
  ]);
  const failed = subscription.error ?? agreedPrice.error;
  if (failed) throw new Error(failed.message);

  const agreed = agreedPrice.data?.value ?? null;
  const subscriptionId = subscription.data?.asaas_subscription_id;
  const { companyId, company, segment } = session.account;
  if (!subscriptionId) {
    const [owner, { trial }] = await Promise.all([isOwner(session), getTrialState()]);
    const noCharges = !isClientPath("/dashboard/cobrancas", segment, undefined);
    return { state: "new", company, isOwner: owner, agreed, noCharges, test: config.test, trial };
  }

  try {
    await syncInvoices(admin, config, companyId, subscriptionId);
  } catch (error) {
    // Com o Asaas fora do ar, a tela mostra o que o banco já tem.
    console.error("assinatura: não consegui atualizar as faturas", error);
  }

  const result = await session.supabase.from("invoices").select("*").order("due_date", { ascending: false });
  if (result.error) throw new Error(result.error.message);

  const history = result.data.map((row) => ({
    id: row.asaas_payment_id,
    value: row.value,
    due: row.due_date,
    status: row.status,
  }));
  // A mais antiga em aberto é a que precisa ser paga primeiro.
  const oldest = result.data.findLast((row) => row.status === "pendente");
  const open = oldest
    ? {
        id: oldest.asaas_payment_id,
        value: oldest.value,
        due: oldest.due_date,
        status: oldest.status,
        cardUrl: oldest.invoice_url,
        ...(await paymentDetails(config, oldest.asaas_payment_id, oldest.boleto_url)),
      }
    : null;

  // Vale o plano contratado; sem ele, o do valor da fatura mais nova.
  const billed = history.find((invoice) => invoice.status !== "cancelada")?.value ?? subscription.data?.value;
  const plan = findPlan(subscription.data?.plan)?.name ?? (billed === undefined ? null : planName(billed, agreed));

  return { state: "active", plan, test: config.test, open, history };
}
