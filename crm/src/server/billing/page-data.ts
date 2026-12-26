// O que a tela Assinatura mostra.

import type { Trial } from "@/lib/billing";
import { findPlan, planName } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { getSession, type Session } from "../session";
import { billingConfig } from "./config";
import { syncInvoices } from "./invoices";
import { getTrialState } from "./state";
import { adoptSubscription } from "./subscriptions";

export interface InvoiceItem {
  id: string;
  value: number;
  /** "2026-01-31" */
  due: string;
  status: "pendente" | "paga" | "cancelada";
}

export interface OpenInvoice extends InvoiceItem {
  /** A página da Stripe para pagar esta fatura, no cartão ou no boleto. */
  payUrl: string;
}

export type BillingPage =
  | { state: "demo" }
  | { state: "closed" }
  /** agreed: valor combinado com a empresa (plano Empresarial), quando houver. trial: o teste grátis, se houver. */
  | {
      state: "new";
      isOwner: boolean;
      agreed: number | null;
      test: boolean;
      trial: Trial | null;
    }
  | { state: "active"; plan: string | null; test: boolean; open: OpenInvoice | null; history: InvoiceItem[] };

export async function isOwner({ supabase, account }: Session) {
  const { data } = await supabase.from("company_members").select("role").eq("user_id", account.userId).maybeSingle();
  return data?.role === "owner";
}

export async function getBillingPage(): Promise<BillingPage> {
  const session = await getSession();
  if (!session) return { state: "demo" };

  const config = billingConfig();
  const admin = createAdminClient();
  if (!config || !admin) return { state: "closed" };

  const [subscription, agreedPrice] = await Promise.all([
    session.supabase
      .from("subscriptions")
      .select("stripe_customer_id, stripe_subscription_id, value, plan")
      .maybeSingle(),
    session.supabase.from("agreed_prices").select("value").maybeSingle(),
  ]);
  const failed = subscription.error ?? agreedPrice.error;
  if (failed) throw new Error(failed.message);

  const agreed = agreedPrice.data?.value ?? null;
  const { companyId } = session.account;
  let subscriptionId = subscription.data?.stripe_subscription_id ?? null;
  const customerId = subscription.data?.stripe_customer_id;
  // Quem voltou da página de pagamento antes de o aviso da Stripe chegar.
  if (!subscriptionId && customerId) {
    subscriptionId = await adoptSubscription(admin, config, companyId, customerId).catch((error) => {
      reportWarning("assinatura: não consegui conferir na Stripe", error);
      return null;
    });
  }
  if (!subscriptionId) {
    const [owner, { trial }] = await Promise.all([isOwner(session), getTrialState()]);
    return { state: "new", isOwner: owner, agreed, test: config.test, trial };
  }

  try {
    await syncInvoices(admin, config, companyId, subscriptionId);
  } catch (error) {
    // Com a Stripe fora do ar, a tela mostra o que o banco já tem.
    reportWarning("assinatura: não consegui atualizar as faturas", error);
  }

  const result = await session.supabase.from("invoices").select("*").order("due_date", { ascending: false });
  if (result.error) throw new Error(result.error.message);

  const history = result.data.map((row) => ({
    id: row.stripe_invoice_id,
    value: row.value,
    due: row.due_date,
    status: row.status,
  }));
  // A mais antiga em aberto é a que precisa ser paga primeiro.
  const oldest = result.data.findLast((row) => row.status === "pendente");
  const open = oldest
    ? {
        id: oldest.stripe_invoice_id,
        value: oldest.value,
        due: oldest.due_date,
        status: oldest.status,
        payUrl: oldest.invoice_url,
      }
    : null;

  // Vale o plano contratado; sem ele, o do valor da fatura mais nova.
  const billed = history.find((invoice) => invoice.status !== "cancelada")?.value ?? subscription.data?.value;
  const plan = findPlan(subscription.data?.plan)?.name ?? (billed === undefined ? null : planName(billed, agreed));

  return { state: "active", plan, test: config.test, open, history };
}
