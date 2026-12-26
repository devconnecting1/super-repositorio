"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { daysBetween, todayInBrazil } from "@/lib/brazil-date";
import { isVaultReady, seal } from "@/lib/cofre";
import { findByName } from "@/lib/people";
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import { AsaasError, getPayment } from "./billing/asaas";
import { asaasUrl } from "./billing/invoices";
import { isOwner } from "./billing/page-data";
import { planRefusal } from "./billing/plan";
import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { dataAdmin } from "./client-project/data";
import {
  accountStatus,
  applyNotify,
  commercialInfo,
  createBoleto,
  createCompanyCustomer,
  createWebhook,
  deleteWebhooksFor,
  explainAsaas,
  findCustomer,
  findPayment,
  type Notify,
} from "./cobranca/asaas";
import { companyAuth, getCompanyAsaas, webhookUrl } from "./cobranca/conta";
import { applyPayment } from "./cobranca/sync";
import type { SaveResult } from "./data-actions";
import { getSession, type Session } from "./session";
import { createHash, randomBytes } from "node:crypto";

export type ConnectResult = { ok: true; warning?: string } | { ok: false; error: string };

const PATH = "/dashboard/cobrancas";

/** A ligação com o Asaas aparece em Cobranças, Notas fiscais e Configurações: atualiza o painel todo. */
const refreshPanel = () => revalidatePath("/dashboard", "layout");
const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const CLOSED = "O recebimento por Pix e boleto ainda não está liberado neste SIGRA.";
const ONLY_OWNER = "Só o dono da conta pode mexer na ligação com o Asaas.";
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
  // As chaves do Asaas começam com "$aact_".
  apiKey: z
    .string()
    .trim()
    .regex(/^\$aact_\S{20,500}$/),
  notify: z.enum(["nenhum", "email", "whatsapp"]),
});

/** Confere a chave no próprio Asaas, cria o aviso automático e guarda a chave cifrada. */
export async function connectAsaas(input: z.input<typeof connectSchema>): Promise<ConnectResult> {
  const parsed = connectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Cole a chave inteira. Ela começa com "$aact_".' };
  const current = await context({ ownerOnly: true });
  if ("error" in current) return { ok: false, error: current.error };
  const refusal = await planRefusal("pix");
  if (refusal) return { ok: false, error: refusal };

  const { session, admin } = current;
  const { companyId, email, company } = session.account;
  const { apiKey, notify } = parsed.data;
  const auth = companyAuth(apiKey);
  const url = webhookUrl(companyId);
  // O Asaas mostra o token só agora; aqui fica guardado só o resumo dele.
  const token = randomBytes(32).toString("base64url");

  let approved = true;
  let accountName = company;
  let webhookId: string;
  try {
    approved = (await accountStatus(auth)).general === "APPROVED";
    const info = await commercialInfo(auth).catch(() => null);
    accountName = [info?.companyName, info?.tradingName, info?.name].find(Boolean) ?? company;
    await deleteWebhooksFor(auth, url);
    webhookId = (await createWebhook(auth, { url, email, authToken: token })).id;
  } catch (error) {
    console.error("cobrança: não consegui ligar a conta", error instanceof Error ? error.message : error);
    return { ok: false, error: explainAsaas(error) };
  }

  const saved = await admin.from("payment_accounts").upsert({
    company_id: companyId,
    environment: apiKey.startsWith("$aact_hmlg_") ? "testes" : "producao",
    account_name: accountName.slice(0, 160),
    notify,
    api_key_cipher: seal(apiKey, companyId),
    webhook_id: webhookId,
    webhook_token_hash: createHash("sha256").update(token).digest("hex"),
    connected_at: new Date().toISOString(),
  });
  if (saved.error) return { ok: false, error: FAILED };
  // Os cadastros de cliente são de cada conta do Asaas: uma conta nova começa sem nenhum.
  const cleared = await admin.from("gateway_customers").delete().eq("company_id", companyId);
  if (cleared.error) return { ok: false, error: FAILED };

  refreshPanel();
  return {
    ok: true,
    warning: approved ? undefined : "Conta ligada. O Asaas ainda não aprovou o seu cadastro: confira lá.",
  };
}

export async function disconnectAsaas(): Promise<SaveResult> {
  const current = await context({ ownerOnly: true });
  if ("error" in current) return { ok: false, error: current.error };
  const { session, admin } = current;
  const { companyId } = session.account;

  const account = await getCompanyAsaas(companyId, admin);
  if (account) {
    // Se a chave já não vale, o aviso fica no Asaas e o SIGRA passa a ignorá-lo.
    await deleteWebhooksFor(account, webhookUrl(companyId)).catch(() => undefined);
  }
  const customers = await admin.from("gateway_customers").delete().eq("company_id", companyId);
  const removed = await admin.from("payment_accounts").delete().eq("company_id", companyId);
  if (customers.error || removed.error) return { ok: false, error: FAILED };

  refreshPanel();
  return { ok: true };
}

export async function setNotify(notify: Notify): Promise<SaveResult> {
  const parsed = connectSchema.shape.notify.safeParse(notify);
  if (!parsed.success) return { ok: false, error: FAILED };
  const current = await context({ ownerOnly: true });
  if ("error" in current) return { ok: false, error: current.error };

  const { session, admin } = current;
  const saved = await admin
    .from("payment_accounts")
    .update({ notify: parsed.data })
    .eq("company_id", session.account.companyId);
  if (saved.error) return { ok: false, error: FAILED };
  refreshPanel();
  return { ok: true };
}

const boletoSchema = z.object({
  chargeId: z.uuid(),
  // Vazio quando o cliente já está cadastrado no Asaas.
  document: z
    .string()
    .transform((text) => text.replace(/[.\-/\s]/g, "").toUpperCase())
    .pipe(z.string().regex(/^(\d{11}|[0-9A-Z]{12}\d{2})?$/)),
  email: z.union([z.literal(""), z.email()]),
  phone: z
    .string()
    .transform((text) => text.replace(/\D/g, ""))
    .pipe(z.string().regex(/^(\d{10,11})?$/)),
});

/** O cadastro em Clientes com o mesmo nome e, se houver, o cliente já criado no Asaas. */
async function knownCustomer(admin: SupabaseAdmin, companyId: string, person: string) {
  const clients = await admin.from("clients").select("id, name").eq("company_id", companyId).limit(5000);
  if (clients.error) throw new Error(clients.error.message);
  const client = findByName(clients.data, person);
  if (!client) return { client: null, customer: null };

  const customer = await admin
    .from("gateway_customers")
    .select("asaas_customer_id, notify")
    .eq("company_id", companyId)
    .eq("client_id", client.id)
    .maybeSingle();
  if (customer.error) throw new Error(customer.error.message);
  return { client, customer: customer.data };
}

/** Se a pessoa da cobrança já está cadastrada no Asaas, a tela não pede CPF. */
export async function isKnownCustomer(chargeId: string): Promise<boolean> {
  const current = await context();
  if ("error" in current || !z.uuid().safeParse(chargeId).success) return false;
  const { session, admin } = current;
  const charge = await session.db.from("charges").select("person").eq("id", chargeId).maybeSingle();
  if (!charge.data) return false;
  const { customer } = await knownCustomer(admin, session.account.companyId, charge.data.person);
  return customer !== null;
}

/** Cria o boleto (com Pix) de uma cobrança na conta Asaas da empresa. */
export async function createCharge(input: z.input<typeof boletoSchema>): Promise<SaveResult> {
  const parsed = boletoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira o CPF ou CNPJ, o e-mail e o WhatsApp com DDD." };
  const current = await context();
  if ("error" in current) return { ok: false, error: current.error };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  const refusal = await planRefusal("pix");
  if (refusal) return { ok: false, error: refusal };

  const { session, admin } = current;
  const { companyId } = session.account;
  const { chargeId, document, email, phone } = parsed.data;

  // Lida com o login da pessoa: o banco só devolve cobrança da própria empresa.
  const charge = await session.db.from("charges").select("*").eq("id", chargeId).maybeSingle();
  if (charge.error || !charge.data) return { ok: false, error: "Não encontrei esta cobrança." };
  if (charge.data.paid_at) return { ok: false, error: "Esta cobrança já está paga." };
  if (charge.data.asaas_payment_id) {
    revalidatePath(PATH);
    return { ok: true };
  }
  const account = await getCompanyAsaas(companyId, admin);
  if (!account) return { ok: false, error: "Ligue a conta do Asaas antes." };

  const { person, description, value, due_date: due } = charge.data;
  const { client, customer } = await knownCustomer(admin, companyId, person);
  if (!customer && !document) return { ok: false, error: "Informe o CPF ou CNPJ de quem vai pagar." };

  // Dois cliques não viram dois boletos: só quem conseguir marcar a cobrança continua.
  const stale = new Date(Date.now() - 120_000).toISOString();
  const claim = await admin
    .from("charges")
    .update({ gateway_claimed_at: new Date().toISOString() })
    .eq("id", chargeId)
    .eq("company_id", companyId)
    .is("asaas_payment_id", null)
    .or(`gateway_claimed_at.is.null,gateway_claimed_at.lt."${stale}"`)
    .select("id");
  if (claim.error) return { ok: false, error: FAILED };
  if (claim.data.length === 0) {
    return { ok: false, error: "O boleto está sendo criado. Espere um minuto e atualize a página." };
  }

  try {
    let payment = await findPayment(account, chargeId);
    if (!payment) {
      // Um CPF digitado vale mais que o cadastro guardado.
      let customerId = document ? null : (customer?.asaas_customer_id ?? null);
      // Os avisos que o cliente tem hoje. "externo": cadastro da própria empresa, que o SIGRA não muda.
      let applied = customer?.notify ?? "externo";
      if (!customerId) {
        customerId = (await findCustomer(account, document))?.id ?? null;
        if (customerId !== customer?.asaas_customer_id) applied = "externo";
      }
      if (!customerId) {
        const data = { name: person, cpfCnpj: document, externalReference: client?.id ?? chargeId };
        const contact = { email: email || undefined, mobilePhone: phone || undefined };
        customerId = (await createCompanyCustomer(account, { ...data, ...contact })).id;
        applied = "nenhum";
      }
      if (applied !== "externo" && applied !== account.notify) {
        await applyNotify(account, customerId, account.notify);
        applied = account.notify;
      }
      if (client) {
        const link = { company_id: companyId, client_id: client.id, asaas_customer_id: customerId };
        const saved = await admin.from("gateway_customers").upsert({ ...link, notify: applied });
        if (saved.error) throw new Error(saved.error.message);
      }
      // O Asaas não aceita vencimento no passado: cobrança atrasada sai com vencimento hoje.
      const today = todayInBrazil();
      const dueDate = daysBetween(today, due) < 0 ? today : due;
      const boleto = { customer: customerId, value, dueDate, description, externalReference: chargeId };
      payment = await createBoleto(account, boleto);
    }

    const saved = await admin
      .from("charges")
      .update({
        asaas_payment_id: payment.id,
        payment_url: asaasUrl(payment.invoiceUrl),
        gateway_status: "aberta",
        gateway_claimed_at: null,
      })
      .eq("id", chargeId)
      .eq("company_id", companyId);
    if (saved.error) throw new Error(saved.error.message);
  } catch (error) {
    console.error("cobrança: não consegui criar o boleto", error instanceof Error ? error.message : error);
    await admin.from("charges").update({ gateway_claimed_at: null }).eq("id", chargeId).eq("company_id", companyId);
    return { ok: false, error: explainAsaas(error) };
  }

  revalidatePath(PATH);
  return { ok: true };
}

/** "Conferir pagamentos": pergunta ao Asaas sobre os boletos em aberto, caso algum aviso tenha se perdido. */
export async function refreshCharges(): Promise<SaveResult> {
  const current = await context();
  if ("error" in current) return { ok: false, error: current.error };
  const { session, admin } = current;
  const { companyId } = session.account;
  const account = await getCompanyAsaas(companyId, admin);
  if (!account) return { ok: false, error: "Ligue a conta do Asaas antes." };

  const open = await session.db
    .from("charges")
    .select("asaas_payment_id")
    .not("asaas_payment_id", "is", null)
    .is("paid_at", null)
    .order("due_date")
    .limit(30);
  if (open.error) return { ok: false, error: FAILED };

  try {
    for (const row of open.data) {
      if (!row.asaas_payment_id) continue;
      try {
        await applyPayment(admin, companyId, await getPayment(account, row.asaas_payment_id));
      } catch (error) {
        // Um boleto que não existe mais nesta conta não para a conferência dos outros.
        if (!(error instanceof AsaasError && error.status === 404)) throw error;
      }
    }
  } catch (error) {
    console.error("cobrança: não consegui conferir", error instanceof Error ? error.message : error);
    return { ok: false, error: explainAsaas(error) };
  }

  revalidatePath(PATH);
  return { ok: true };
}
