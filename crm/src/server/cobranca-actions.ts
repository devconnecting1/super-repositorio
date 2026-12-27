"use server";

import { revalidatePath } from "next/cache";

import type Stripe from "stripe";
import { z } from "zod";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { todayInBrazil } from "@/lib/brazil-date";
import { isVaultReady, seal } from "@/lib/cofre";
import { findByName } from "@/lib/people";
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { isOwner } from "./billing/page-data";
import { planRefusal } from "./billing/plan";
import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { explainStripe, isMissing, isTestKey, stripeClient, stripeUrl, toCents } from "./billing/stripe";
import { dataAdmin } from "./client-project/data";
import { getCompanyStripe, removeWebhooks, WEBHOOK_EVENTS, webhookUrl } from "./cobranca/conta";
import { applyInvoice } from "./cobranca/sync";
import type { SaveResult } from "./data-actions";
import { getSession, type Session } from "./session";

export type ConnectResult = { ok: true; warning?: string } | { ok: false; error: string };

const PATH = "/dashboard/cobrancas";

/** A ligação com a Stripe aparece em Cobranças e Configurações: atualiza o painel todo. */
const refreshPanel = () => revalidatePath("/dashboard", "layout");
const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const CLOSED = "O recebimento por boleto e cartão ainda não está liberado neste SIGRA.";
const ONLY_OWNER = "Só o dono da conta pode mexer na ligação com a Stripe.";
const FAILED = "Não consegui salvar. Tente de novo.";

type Context = { error: string } | { session: Session; admin: SupabaseAdmin };

/** Quem está logado, com a chave secreta do banco e, se pedido, só o dono. */
async function context({ ownerOnly = false } = {}): Promise<Context> {
  const session = await getSession();
  if (!session) return { error: NO_SESSION };
  const admin = await dataAdmin(session.account.companyId);
  if (!admin || !isVaultReady()) return { error: CLOSED };
  if (ownerOnly && !(await isOwner(session))) return { error: ONLY_OWNER };
  return { session, admin };
}

const connectSchema = z.object({
  // Só chave restrita: ela libera o que o SIGRA usa e nada do resto da conta.
  apiKey: z
    .string()
    .trim()
    .regex(/^rk_(live|test)_[A-Za-z0-9]{16,250}$/),
});

/** O nome da conta e se ela já pode cobrar. Uma chave sem acesso a isso continua valendo. */
async function accountDetails(client: Stripe, fallback: string) {
  try {
    const account = await client.accounts.retrieveCurrent();
    const name = account.settings?.dashboard?.display_name || account.business_profile?.name;
    return { name: name || fallback, approved: account.charges_enabled };
  } catch {
    return { name: fallback, approved: true };
  }
}

/** Confere a chave na própria Stripe, cria o aviso automático e guarda tudo cifrado. */
export async function connectStripe(input: z.input<typeof connectSchema>): Promise<ConnectResult> {
  const parsed = connectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Cole a chave restrita inteira. Ela começa com "rk_".' };
  const current = await context({ ownerOnly: true });
  if ("error" in current) return { ok: false, error: current.error };
  const refusal = await planRefusal("cobranca");
  if (refusal) return { ok: false, error: refusal };

  const { session, admin } = current;
  const { companyId, company } = session.account;
  const { apiKey } = parsed.data;
  const client = stripeClient(apiKey);

  let endpoint: Stripe.WebhookEndpoint;
  let details: { name: string; approved: boolean };
  try {
    // Ler já mostra se a chave tem as duas permissões; o aviso é criado por último.
    await client.customers.list({ limit: 1 });
    await client.invoices.list({ limit: 1 });
    await removeWebhooks(client, companyId);
    endpoint = await client.webhookEndpoints.create({
      url: webhookUrl(companyId),
      enabled_events: WEBHOOK_EVENTS,
      description: "SIGRA: baixa automática das cobranças",
    });
    details = await accountDetails(client, company);
  } catch (error) {
    reportWarning("cobrança: não consegui ligar a conta", error);
    return { ok: false, error: explainStripe(error) };
  }

  // O segredo do aviso só aparece agora, na criação.
  if (!endpoint.secret) return { ok: false, error: FAILED };
  const saved = await admin.from("payment_accounts").upsert({
    company_id: companyId,
    environment: isTestKey(apiKey) ? "testes" : "producao",
    account_name: details.name.slice(0, 160),
    api_key_cipher: seal(apiKey, companyId),
    webhook_id: endpoint.id,
    webhook_secret_cipher: seal(endpoint.secret, companyId, "aviso-stripe"),
    connected_at: new Date().toISOString(),
  });
  if (saved.error) return { ok: false, error: FAILED };
  // Os cadastros de cliente são de cada conta da Stripe: uma conta nova começa sem nenhum.
  const cleared = await admin.from("gateway_customers").delete().eq("company_id", companyId);
  if (cleared.error) return { ok: false, error: FAILED };

  refreshPanel();
  return {
    ok: true,
    warning: details.approved ? undefined : "Conta ligada. A Stripe ainda não liberou as cobranças: confira lá.",
  };
}

export async function disconnectStripe(): Promise<SaveResult> {
  const current = await context({ ownerOnly: true });
  if ("error" in current) return { ok: false, error: current.error };
  const { session, admin } = current;
  const { companyId } = session.account;

  const account = await getCompanyStripe(companyId, admin);
  if (account) {
    // Se a chave já não vale, o aviso fica na Stripe e o SIGRA passa a ignorá-lo.
    await removeWebhooks(account.client, companyId).catch(() => undefined);
  }
  const customers = await admin.from("gateway_customers").delete().eq("company_id", companyId);
  const removed = await admin.from("payment_accounts").delete().eq("company_id", companyId);
  if (customers.error || removed.error) return { ok: false, error: FAILED };

  refreshPanel();
  return { ok: true };
}

const linkSchema = z.object({ chargeId: z.uuid(), email: z.union([z.literal(""), z.email()]) });

/** O cliente desta cobrança na Stripe da empresa: o já criado para o cadastro em Clientes, ou um novo. */
async function customerFor(
  admin: SupabaseAdmin,
  client: Stripe,
  companyId: string,
  charge: { id: string; person: string },
  email: string,
) {
  const people = await admin.from("clients").select("id, name").eq("company_id", companyId).limit(5000);
  if (people.error) throw new Error(people.error.message);
  const person = findByName(people.data, charge.person);

  if (person) {
    const known = await admin
      .from("gateway_customers")
      .select("stripe_customer_id")
      .eq("company_id", companyId)
      .eq("client_id", person.id)
      .maybeSingle();
    if (known.error) throw new Error(known.error.message);
    const id = known.data?.stripe_customer_id;
    if (id) {
      try {
        if (email) await client.customers.update(id, { email });
        return id;
      } catch (error) {
        // Apagado na Stripe: nasce outro abaixo.
        if (!isMissing(error)) throw error;
      }
    }
  }

  const created = await client.customers.create({
    name: charge.person,
    email: email || undefined,
    preferred_locales: ["pt-BR"],
    metadata: { sigra: person?.id ?? charge.id },
  });
  if (person) {
    const link = { company_id: companyId, client_id: person.id, stripe_customer_id: created.id };
    const saved = await admin.from("gateway_customers").upsert(link);
    if (saved.error) throw new Error(saved.error.message);
  }
  return created.id;
}

/** A fatura já criada para esta cobrança, se uma tentativa anterior parou no meio. */
async function findInvoice(client: Stripe, customerId: string, chargeId: string) {
  const { data } = await client.invoices.list({ customer: customerId, limit: 100 });
  return data.find((invoice) => invoice.metadata?.sigra_charge_id === chargeId && invoice.status !== "void");
}

/** Uma fatura na Stripe da empresa: a página dela aceita o que a conta tiver ligado (cartão, boleto). */
async function openInvoice(
  client: Stripe,
  customerId: string,
  charge: { id: string; description: string; value: number; due_date: string },
) {
  let invoice = await findInvoice(client, customerId, charge.id);
  if (!invoice) {
    // A Stripe não aceita vencimento no passado: cobrança atrasada sai com vencimento hoje.
    const today = todayInBrazil();
    const late = charge.due_date.localeCompare(today) < 0;
    const day = late ? today : charge.due_date;
    invoice = await client.invoices.create({
      customer: customerId,
      collection_method: "send_invoice",
      due_date: Math.floor(Date.parse(`${day}T23:59:59-03:00`) / 1000),
      currency: "brl",
      description: charge.description,
      metadata: { sigra_charge_id: charge.id },
      auto_advance: false,
      pending_invoice_items_behavior: "exclude",
    });
  }
  if (invoice.status !== "draft") return invoice;
  if (invoice.total === 0) {
    await client.invoiceItems.create({
      customer: customerId,
      invoice: invoice.id,
      amount: toCents(charge.value),
      currency: "brl",
      description: charge.description,
    });
  }
  return await client.invoices.finalizeInvoice(invoice.id, { auto_advance: false });
}

/** Cria o link de pagamento (boleto ou cartão) de uma cobrança na conta Stripe da empresa. */
export async function createCharge(input: z.input<typeof linkSchema>): Promise<SaveResult> {
  const parsed = linkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira o e-mail." };
  const current = await context();
  if ("error" in current) return { ok: false, error: current.error };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  const refusal = await planRefusal("cobranca");
  if (refusal) return { ok: false, error: refusal };

  const { session, admin } = current;
  const { companyId } = session.account;
  const { chargeId, email } = parsed.data;

  // Lida com o login da pessoa: o banco só devolve cobrança da própria empresa.
  const charge = await session.db.from("charges").select("*").eq("id", chargeId).maybeSingle();
  if (charge.error || !charge.data) return { ok: false, error: "Não encontrei esta cobrança." };
  if (charge.data.paid_at) return { ok: false, error: "Esta cobrança já está paga." };
  if (charge.data.stripe_invoice_id) {
    revalidatePath(PATH);
    return { ok: true };
  }
  const account = await getCompanyStripe(companyId, admin);
  if (!account) return { ok: false, error: "Ligue a conta da Stripe antes." };

  // Dois cliques não viram dois links: só quem conseguir marcar a cobrança continua.
  const stale = new Date(Date.now() - 120_000).toISOString();
  const claim = await admin
    .from("charges")
    .update({ gateway_claimed_at: new Date().toISOString() })
    .eq("id", chargeId)
    .eq("company_id", companyId)
    .is("stripe_invoice_id", null)
    .or(`gateway_claimed_at.is.null,gateway_claimed_at.lt."${stale}"`)
    .select("id");
  if (claim.error) return { ok: false, error: FAILED };
  if (claim.data.length === 0) {
    return { ok: false, error: "O link está sendo criado. Espere um minuto e atualize a página." };
  }

  try {
    const customerId = await customerFor(admin, account.client, companyId, charge.data, email);
    const invoice = await openInvoice(account.client, customerId, charge.data);
    const saved = await admin
      .from("charges")
      .update({
        stripe_invoice_id: invoice.id,
        payment_url: stripeUrl(invoice.hosted_invoice_url),
        gateway_status: invoice.status === "paid" ? "paga" : "aberta",
        gateway_claimed_at: null,
      })
      .eq("id", chargeId)
      .eq("company_id", companyId);
    if (saved.error) throw new Error(saved.error.message);
    // Com e-mail, a própria Stripe manda o link. Se falhar, ele já está na tela para mandar pelo WhatsApp.
    if (email && invoice.status === "open") {
      await account.client.invoices
        .sendInvoice(invoice.id)
        .catch((error) => reportWarning("cobrança: a Stripe não mandou o e-mail", error));
    }
  } catch (error) {
    reportWarning("cobrança: não consegui criar o link", error);
    await admin.from("charges").update({ gateway_claimed_at: null }).eq("id", chargeId).eq("company_id", companyId);
    return { ok: false, error: explainStripe(error) };
  }

  revalidatePath(PATH);
  return { ok: true };
}

/** "Conferir pagamentos": pergunta à Stripe sobre os links em aberto, caso algum aviso tenha se perdido. */
export async function refreshCharges(): Promise<SaveResult> {
  const current = await context();
  if ("error" in current) return { ok: false, error: current.error };
  const { session, admin } = current;
  const { companyId } = session.account;
  const account = await getCompanyStripe(companyId, admin);
  if (!account) return { ok: false, error: "Ligue a conta da Stripe antes." };

  const open = await session.db
    .from("charges")
    .select("stripe_invoice_id")
    .not("stripe_invoice_id", "is", null)
    .is("paid_at", null)
    .order("due_date")
    .limit(30);
  if (open.error) return { ok: false, error: FAILED };

  try {
    for (const row of open.data) {
      if (!row.stripe_invoice_id) continue;
      try {
        await applyInvoice(admin, companyId, await account.client.invoices.retrieve(row.stripe_invoice_id));
      } catch (error) {
        // Uma fatura que não existe mais nesta conta não para a conferência das outras.
        if (!isMissing(error)) throw error;
      }
    }
  } catch (error) {
    reportWarning("cobrança: não consegui conferir", error);
    return { ok: false, error: explainStripe(error) };
  }

  revalidatePath(PATH);
  return { ok: true };
}
