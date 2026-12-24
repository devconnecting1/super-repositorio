// Leitura dos dados da empresa. Cada função devolve null quando não há conta; o painel já barra antes.
import type { BoardKind, Ticket } from "@/app/(main)/dashboard/_components/board/data";
import type { CatalogItem, CatalogKind } from "@/app/(main)/dashboard/_components/catalog/data";
import type { AgendaKind, SavedEvent } from "@/app/(main)/dashboard/_components/module-agenda/data";
import type { RecordItem, RecordKind } from "@/app/(main)/dashboard/_components/records/data";
import type { Client } from "@/app/(main)/dashboard/clientes/_components/data";
import type { Charge } from "@/app/(main)/dashboard/cobrancas/_components/data";
import type { CompanyFile } from "@/app/(main)/dashboard/file-manager/_components/company-data";
import type { Task } from "@/app/(main)/dashboard/tasks/_components/company-data";
import { daysBetween, sinceLabel, todayInBrazil } from "@/lib/brazil-date";
import { FILES_BUCKET, fileName } from "@/lib/files";
import { findByName } from "@/lib/people";

import { getSession, type Session } from "./session";

function rows<T>(result: { data: T[] | null; error: { message: string } | null }): T[] {
  // Falha de leitura vira a tela de erro do painel, e não uma lista vazia que parece perda de dados.
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

/** Nome e telefone de cada cadastro, para os lembretes no WhatsApp. */
async function contacts(session: Session) {
  return rows(await session.supabase.from("clients").select("name, phone"));
}

export async function listClients(): Promise<Client[] | null> {
  const session = await getSession();
  if (!session) return null;

  const result = await session.supabase.from("clients").select("*").order("created_at", { ascending: false });
  return rows(result).map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    stage: row.stage,
    origin: row.origin,
    detail: row.detail,
    lastContact: sinceLabel(row.last_contact),
    createdAt: row.created_at,
  }));
}

export async function listCharges(): Promise<Charge[] | null> {
  const session = await getSession();
  if (!session) return null;

  const [result, people] = await Promise.all([
    session.supabase.from("charges").select("*").order("created_at", { ascending: false }),
    contacts(session),
  ]);
  const today = todayInBrazil();
  return rows(result).map((row) => ({
    id: row.id,
    person: row.person,
    description: row.description,
    value: row.value,
    dueInDays: daysBetween(today, row.due_date),
    due: row.due_date,
    paid: row.paid_at !== null,
    paidAt: row.paid_at ?? undefined,
    phone: findByName(people, row.person)?.phone,
    // Antes da migração da cobrança estas colunas não existem.
    paymentUrl: row.payment_url || undefined,
    paymentStatus: row.gateway_status ?? undefined,
  }));
}

export async function listCatalog(kind: CatalogKind): Promise<CatalogItem[] | null> {
  const session = await getSession();
  if (!session) return null;

  const result = await session.supabase
    .from("catalog_items")
    .select("*")
    .eq("kind", kind)
    .order("created_at", { ascending: false });
  return rows(result).map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    detail: row.detail,
    price: row.price,
    active: row.active,
  }));
}

export async function listTickets(kind: BoardKind): Promise<Ticket[] | null> {
  const session = await getSession();
  if (!session) return null;

  const result = await session.supabase
    .from("tickets")
    .select("*")
    .eq("kind", kind)
    .order("number", { ascending: false });
  return rows(result).map((row) => ({
    id: row.id,
    number: row.number,
    person: row.person,
    description: row.description,
    value: row.value,
    stage: row.stage,
    createdAt: row.created_at,
  }));
}

export async function listEvents(kind: AgendaKind): Promise<SavedEvent[] | null> {
  const session = await getSession();
  if (!session) return null;

  const [result, people] = await Promise.all([
    session.supabase.from("events").select("*").eq("kind", kind).order("starts_at"),
    contacts(session),
  ]);
  return rows(result).map((row) => ({
    id: row.id,
    subject: row.subject,
    person: row.person,
    start: row.starts_at,
    phone: findByName(people, row.person)?.phone,
  }));
}

export async function listRecords(kind: RecordKind): Promise<RecordItem[] | null> {
  const session = await getSession();
  if (!session) return null;

  const result = await session.supabase
    .from("records")
    .select("*")
    .eq("kind", kind)
    .order("created_at", { ascending: false });
  const today = todayInBrazil();
  return rows(result).map((row) => ({
    id: row.id,
    name: row.name,
    detail: row.detail,
    status: row.status,
    value: row.value ?? undefined,
    deal: row.deal ?? undefined,
    due: row.due_date ?? undefined,
    dueInDays: row.due_date ? daysBetween(today, row.due_date) : undefined,
    createdAt: row.created_at,
  }));
}

export async function listTasks(): Promise<Task[] | null> {
  const session = await getSession();
  if (!session) return null;

  const result = await session.supabase.from("tasks").select("*").order("created_at", { ascending: false });
  return rows(result).map((row) => ({
    id: row.id,
    title: row.title,
    due: row.due_date ?? undefined,
    doneAt: row.done_at ?? undefined,
  }));
}

/** Os arquivos da empresa. O nome original vai codificado no caminho, porque o armazenamento não aceita acentos. */
export async function listFiles(): Promise<CompanyFile[] | null> {
  const session = await getSession();
  if (!session) return null;

  const { companyId } = session.account;
  const result = await session.supabase.storage
    .from(FILES_BUCKET)
    .list(companyId, { limit: 500, sortBy: { column: "created_at", order: "desc" } });
  if (result.error) throw new Error(result.error.message);
  return result.data.map((item) => ({
    path: `${companyId}/${item.name}`,
    name: fileName(item.name),
    size: Number(item.metadata?.size ?? 0),
    createdAt: item.created_at ?? "",
  }));
}
