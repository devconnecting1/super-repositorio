// Leitura dos dados da empresa. Cada função devolve null quando não há conta; o painel já barra antes.
import { z } from "zod";

import type { BoardKind, Ticket } from "@/app/(main)/dashboard/_components/board/data";
import type { CatalogItem, CatalogKind } from "@/app/(main)/dashboard/_components/catalog/data";
import type { AgendaKind, SavedEvent } from "@/app/(main)/dashboard/_components/module-agenda/data";
import type { RecordItem, RecordKind } from "@/app/(main)/dashboard/_components/records/data";
import type { Client } from "@/app/(main)/dashboard/clientes/_components/data";
import { eventStep, type FichaData, type PersonEvent } from "@/app/(main)/dashboard/clientes/[id]/_components/data";
import type { Charge } from "@/app/(main)/dashboard/cobrancas/_components/data";
import type { CompanyFile } from "@/app/(main)/dashboard/file-manager/_components/company-data";
import type { ProcessData } from "@/app/(main)/dashboard/processos/[id]/_components/data";
import type { Task } from "@/app/(main)/dashboard/tasks/_components/company-data";
import { brazilDay, daysBetween, sinceLabel, todayInBrazil } from "@/lib/brazil-date";
import { FILES_BUCKET, fileName } from "@/lib/files";
import { firstStep, latestDay, type NextStep } from "@/lib/follow-up";
import { findByName } from "@/lib/people";
import type { Database } from "@/lib/supabase/database.types";
import { searchable } from "@/lib/utils";

import { getSession, type Session } from "./session";

function rows<T>(result: { data: T[] | null; error: { message: string } | null }): T[] {
  // Falha de leitura vira a tela de erro do painel, e não uma lista vazia que parece perda de dados.
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

const PAGE = 1000;

/** O Supabase entrega no máximo 1.000 linhas por pedido, e uma planilha importada passa disso. */
async function allRows<T>(page: (from: number, to: number) => PromiseLike<Parameters<typeof rows<T>>[0]>) {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const found = rows(await page(from, from + PAGE - 1));
    all.push(...found);
    if (found.length < PAGE) return all;
  }
}

/** Nome e telefone de cada cadastro, para os lembretes no WhatsApp. */
async function contacts(session: Session) {
  return allRows((from, to) => session.db.from("clients").select("name, phone").order("id").range(from, to));
}

type Tables = Database["public"]["Tables"];

function toClient(row: Tables["clients"]["Row"]): Client {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    stage: row.stage,
    origin: row.origin,
    detail: row.detail,
    lastContact: sinceLabel(row.last_contact),
    lastContactDay: row.last_contact,
    responsibleId: row.responsible_id ?? undefined,
    lostOn: row.lost_on ?? undefined,
    lostReason: row.lost_reason || undefined,
    createdAt: row.created_at,
  };
}

function toTask(row: Tables["tasks"]["Row"]): Task {
  return {
    id: row.id,
    title: row.title,
    due: row.due_date ?? undefined,
    doneAt: row.done_at ?? undefined,
    clientId: row.client_id ?? undefined,
  };
}

/** Visitas e atendimentos, os mais novos primeiro. */
async function appointments(session: Session) {
  return rows(await session.db.from("events").select("*").order("starts_at", { ascending: false }));
}

function toPersonEvent(row: Tables["events"]["Row"]): PersonEvent {
  return {
    id: row.id,
    subject: row.subject,
    person: row.person,
    start: row.starts_at,
    agenda: row.kind === "visitas" ? "visitas" : "atendimentos",
  };
}

/** O compromisso que já passou também conta como contato. */
function withFollowUp(person: Client, events: PersonEvent[], tasks: Task[]): Client {
  const now = Date.now();
  const steps: NextStep[] = tasks.filter((task) => !task.doneAt).map(({ title, due }) => ({ title, due }));
  let lastContactDay = person.lastContactDay ?? todayInBrazil();
  for (const event of events) {
    if (new Date(event.start).getTime() >= now) steps.push(eventStep(event));
    else if (brazilDay(event.start) > lastContactDay) lastContactDay = brazilDay(event.start);
  }
  const lastStepDay = latestDay(...tasks.map((task) => (task.doneAt ? brazilDay(task.doneAt) : undefined)));
  return { ...person, lastContactDay, lastStepDay, lastContact: sinceLabel(lastContactDay), next: firstStep(steps) };
}

export async function listClients(): Promise<Client[] | null> {
  const session = await getSession();
  if (!session) return null;

  // O id desempata quem chegou no mesmo instante, para a virada de página não repetir nem pular ninguém.
  const people = await allRows((from, to) =>
    session.db.from("clients").select("*").order("created_at", { ascending: false }).order("id").range(from, to),
  );
  return people.map(toClient);
}

/** Só o que a busca do topo mostra de cada cadastro. */
export async function listSearchPeople() {
  const session = await getSession();
  if (!session) return null;

  return allRows((from, to) =>
    session.db.from("clients").select("id, name, phone").order("name").order("id").range(from, to),
  );
}

/** Os cadastros com o último contato e o próximo passo de cada um. */
export async function listPeople(): Promise<Client[] | null> {
  const session = await getSession();
  if (!session) return null;

  const [people, tasks, events] = await Promise.all([
    listClients(),
    session.db.from("tasks").select("*").order("created_at", { ascending: false }),
    appointments(session),
  ]);
  if (!people) return null;

  // Compromissos guardam só o nome. Com dois cadastros iguais, não dá para saber de quem é.
  const byName = new Map<string, string | null>();
  for (const person of people) {
    const name = searchable(person.name);
    byName.set(name, byName.has(name) ? null : person.id);
  }
  const eventsOf = new Map<string, PersonEvent[]>();
  for (const row of events) {
    const id = byName.get(searchable(row.person));
    if (id) eventsOf.set(id, [...(eventsOf.get(id) ?? []), toPersonEvent(row)]);
  }
  const tasksOf = new Map<string, Task[]>();
  for (const task of rows(tasks).map(toTask)) {
    if (task.clientId) tasksOf.set(task.clientId, [...(tasksOf.get(task.clientId) ?? []), task]);
  }

  return people.map((person) => withFollowUp(person, eventsOf.get(person.id) ?? [], tasksOf.get(person.id) ?? []));
}

/** A ficha de uma pessoa da empresa, ou null se ela não existe. */
export async function getFicha(id: string): Promise<FichaData | null> {
  const session = await getSession();
  if (!session || !z.uuid().safeParse(id).success) return null;

  const [found, everyone, notes, tasks, events] = await Promise.all([
    session.db.from("clients").select("*").eq("id", id).maybeSingle(),
    contacts(session),
    session.db.from("client_notes").select("*").eq("client_id", id),
    session.db.from("tasks").select("*").eq("client_id", id).order("created_at"),
    appointments(session),
  ]);
  if (found.error) throw new Error(found.error.message);
  if (!found.data) return null;

  const person = toClient(found.data);
  const name = searchable(person.name);
  const sharedName = everyone.filter((other) => searchable(other.name) === name).length > 1;
  const own = sharedName ? [] : events.filter((row) => searchable(row.person) === name).map(toPersonEvent);
  const personTasks = rows(tasks).map(toTask);

  return {
    person: withFollowUp(person, own, personTasks),
    notes: rows(notes).map((row) => ({
      id: row.id,
      kind: row.kind,
      body: row.body,
      day: row.happened_on,
      createdAt: row.created_at,
    })),
    tasks: personTasks,
    events: own,
    sharedName,
  };
}

export async function listCharges(): Promise<Charge[] | null> {
  const session = await getSession();
  if (!session) return null;

  const [result, people] = await Promise.all([
    session.db.from("charges").select("*").order("created_at", { ascending: false }),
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

  const result = await session.db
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

  const result = await session.db.from("tickets").select("*").eq("kind", kind).order("number", { ascending: false });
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
    session.db.from("events").select("*").eq("kind", kind).order("starts_at"),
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

  const records = await allRows((from, to) =>
    session.db
      .from("records")
      .select("*")
      .eq("kind", kind)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  const today = todayInBrazil();
  return records.map((row) => toRecord(row, today));
}

function toRecord(row: Tables["records"]["Row"], today: string): RecordItem {
  return {
    id: row.id,
    name: row.name,
    detail: row.detail,
    status: row.status,
    value: row.value ?? undefined,
    deal: row.deal ?? undefined,
    due: row.due_date ?? undefined,
    dueInDays: row.due_date ? daysBetween(today, row.due_date) : undefined,
    createdAt: row.created_at,
    // Antes da migração dos processos estas colunas não existem.
    caseNumber: row.case_number ?? undefined,
    court: row.court ?? undefined,
    processId: row.process_id ?? undefined,
  };
}

/** Um processo com os prazos e os andamentos dele, ou null se não existe. */
export async function getProcess(id: string): Promise<ProcessData | null> {
  const session = await getSession();
  if (!session || !z.uuid().safeParse(id).success) return null;

  const [found, deadlines, notes] = await Promise.all([
    session.db.from("records").select("*").eq("id", id).eq("kind", "processos").maybeSingle(),
    session.db.from("records").select("*").eq("kind", "prazos").eq("process_id", id),
    session.db
      .from("record_notes")
      .select("*")
      .eq("record_id", id)
      .order("happened_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (found.error) throw new Error(found.error.message);
  if (!found.data) return null;

  const today = todayInBrazil();
  return {
    process: toRecord(found.data, today),
    deadlines: rows(deadlines).map((row) => toRecord(row, today)),
    notes: rows(notes).map((row) => ({ id: row.id, day: row.happened_on, body: row.body, createdAt: row.created_at })),
  };
}

export async function listTasks(): Promise<Task[] | null> {
  const session = await getSession();
  if (!session) return null;

  const result = await session.db.from("tasks").select("*").order("created_at", { ascending: false });
  return rows(result).map(toTask);
}

/** Os arquivos da empresa. O nome original vai codificado no caminho, porque o armazenamento não aceita acentos. */
export async function listFiles(): Promise<CompanyFile[] | null> {
  const session = await getSession();
  if (!session) return null;

  const { companyId } = session.account;
  const result = await session.db.storage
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
