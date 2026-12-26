// O que a tela Notas fiscais e o botão "Emitir nota" mostram.

import { NFSE_PENDING, type NfseNote } from "@/lib/nfse";
import { type CompanyAsaas, getCompanyAsaas } from "@/server/cobranca/conta";
import { reportWarning } from "@/server/errors/watch";

import { isOwner } from "../billing/page-data";
import { planRefusal } from "../billing/plan";
import { dataAdmin } from "../client-project/data";
import { getSession, type Session } from "../session";
import { type AsaasConnection, hasFiscalInfo, listServices, type MunicipalService } from "./api";
import { type NfseSettings, refreshNote } from "./emit";
import { noteStore } from "./store";

/** O que a nota precisa para sair: a ligação com o Asaas e os dados que vão em toda nota. */
export interface NfseSetup {
  isOwner: boolean;
  connection: "none" | "ready" | "no-fiscal-info" | "unreachable";
  test: boolean;
  services: MunicipalService[];
  settings: NfseSettings | null;
  /** A frase de quando o plano da empresa não tem nota fiscal. */
  locked: string | null;
}

export type NfsePage = { state: "demo" } | (NfseSetup & { state: "ready"; notes: NfseNote[] });

export async function getSettings({ db: supabase }: Session): Promise<NfseSettings | null> {
  const { data, error } = await supabase.from("nfse_settings").select("*").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    serviceId: data.service_id,
    serviceCode: data.service_code,
    serviceName: data.service_name,
    issRate: data.iss_rate,
    retainIss: data.retain_iss,
    nbsCode: data.nbs_code,
    taxSituationCode: data.tax_situation_code,
    taxClassificationCode: data.tax_classification_code,
    operationIndicatorCode: data.operation_indicator_code,
    observations: data.observations,
  };
}

/** Pergunta ao Asaas como estão as notas que ainda podem mudar. */
export async function refreshPending(session: Session, conn: AsaasConnection) {
  const admin = await dataAdmin(session.account.companyId);
  if (!admin) return;
  const { data, error } = await session.db
    .from("nfse_notes")
    .select("id, asaas_invoice_id, created_at")
    .in("status", NFSE_PENDING)
    .order("updated_at")
    .limit(10);
  if (error) throw new Error(error.message);

  const store = noteStore(admin, session.account.companyId);
  const results = await Promise.allSettled(
    data.map((row) =>
      refreshNote(conn, store, { id: row.id, asaasInvoiceId: row.asaas_invoice_id, createdAt: row.created_at }),
    ),
  );
  for (const result of results) {
    if (result.status === "rejected") reportWarning("nota fiscal: não consegui atualizar", result.reason);
  }
}

export async function listNotes({ db: supabase }: Session): Promise<NfseNote[]> {
  const { data, error } = await supabase
    .from("nfse_notes")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return data.map((row) => ({
    id: row.id,
    chargeId: row.charge_id,
    person: row.person,
    description: row.description,
    value: row.value,
    issueDate: row.issue_date,
    status: row.status,
    number: row.number,
    pdfUrl: row.pdf_url,
    xmlUrl: row.xml_url,
    message: row.message,
    test: row.test,
  }));
}

async function checkAsaas(conn: AsaasConnection) {
  try {
    if (!(await hasFiscalInfo(conn))) return { connection: "no-fiscal-info" as const, services: [] };
  } catch (error) {
    reportWarning("nota fiscal: não consegui ler os dados fiscais", error);
    return { connection: "unreachable" as const, services: [] };
  }
  // No Portal Nacional a lista não existe: a tela pede o código.
  const services = await listServices(conn).catch(() => []);
  return { connection: "ready" as const, services };
}

async function readSetup(session: Session, conn: CompanyAsaas | null): Promise<NfseSetup> {
  const [asaas, settings, owner, locked] = await Promise.all([
    conn ? checkAsaas(conn) : { connection: "none" as const, services: [] },
    getSettings(session),
    isOwner(session),
    planRefusal("notas"),
  ]);
  return { isOwner: owner, test: conn?.test ?? false, settings, locked, ...asaas };
}

// Sem a tabela ou o cofre (ligação ainda não liberada), a tela abre como "sem Asaas".
const connectionOf = (session: Session) => getCompanyAsaas(session.account.companyId).catch(() => null);

/** Para Configurações. null na demonstração. */
export async function getNfseSetup() {
  const session = await getSession();
  return session && readSetup(session, await connectionOf(session));
}

export async function getNfsePage(): Promise<NfsePage> {
  const session = await getSession();
  if (!session) return { state: "demo" };

  const conn = await connectionOf(session);
  if (conn) {
    // Com o Asaas fora do ar, a tela mostra o que o banco já tem.
    await refreshPending(session, conn).catch((error) => reportWarning("nota fiscal: não consegui atualizar", error));
  }
  const [setup, notes] = await Promise.all([readSetup(session, conn), listNotes(session)]);

  return { state: "ready", ...setup, notes };
}

/** Só o necessário para o botão na lista de cobranças: quais já têm nota. null na demonstração. */
export async function listNotedCharges() {
  const session = await getSession();
  if (!session) return null;
  const { data, error } = await session.db
    .from("nfse_notes")
    .select("charge_id, status")
    .not("status", "in", "(erro,cancelada)");
  // A tela de cobranças não pode cair por causa da nota.
  if (error) return [];
  return data.flatMap((row) => (row.charge_id ? [{ chargeId: row.charge_id, status: row.status }] : []));
}
