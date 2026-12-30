"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { z } from "zod";

import { PRODUCT_IDS, type ProductId } from "@/data/products";
import {
  DEVELOPER_SEGMENT,
  isSegmentFixed,
  SEGMENT_FIXED,
  SEGMENTS,
  type SegmentId,
  TEAM_SIZES,
} from "@/data/segments";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { todayInBrazil } from "@/lib/brazil-date";
import { lostNote } from "@/lib/lost";
import { PHOTOS_BUCKET } from "@/lib/photos";
import { createAdminClient } from "@/lib/supabase/admin";

import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { mirrorCompany } from "./client-project/mirror";
import { setCompanyCookies } from "./company-cookies";
import { syncAgenda } from "./google/agenda";
import { prepareSamples } from "./samples";
import { getSession, type Session } from "./session";
import { unlockSettings } from "./settings-lock";

/** `warning`: salvou, mas algo em volta não deu certo e a pessoa precisa saber. */
export type SaveResult = { ok: true; warning?: string } | { ok: false; error: string };

const NO_SESSION = "Sua sessão terminou. Entre de novo para salvar.";
const INVALID = "Confira os campos e tente de novo.";
const FAILED = "Não consegui salvar. Tente de novo.";
const ONLY_OWNER_COMPANY = "Só o dono da conta muda o nome, o segmento e o tamanho da equipe.";

const id = z.uuid();
const name = z.string().trim().min(1).max(120);
const short = z.string().trim().max(60);
const long = z.string().trim().max(200);
const money = z.number().positive().max(9_999_999_999);
const amount = z.number().min(0).max(9_999_999_999);
const day = z.iso.date();
/** Toda ficha, seja de quem for. */
const FICHA = "/(main)/dashboard/clientes/[id]";
const PROCESS = "/(main)/dashboard/processos/[id]";

const catalogKind = z.enum(["cardapio", "servicos", "planos"]);
const boardKind = z.enum(["pedidos", "orcamentos", "ordens", "chamados"]);
const agendaKind = z.enum(["atendimentos", "visitas"]);
const recordKind = z.enum(["matriculas", "turmas", "processos", "prazos", "imoveis", "contratos"]);

/** `show`: a mensagem foi escrita para a pessoa; as do banco não aparecem. */
type Write = PromiseLike<{ error: { message: string; show?: boolean } | null }>;

/** Confere a sessão e os campos, grava e atualiza a tela. O banco só deixa mexer na própria empresa. */
async function save<T>(
  schema: z.ZodType<T>,
  input: unknown,
  path: string,
  write: (data: T, session: Session) => Write,
  { evenWhenOverdue = false } = {},
) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID } satisfies SaveResult;

  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION } satisfies SaveResult;
  // O banco também barra; aqui é para explicar o motivo em vez de parecer que salvou.
  if (!evenWhenOverdue && (await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) {
    return { ok: false, error: await readOnlyMessage() } satisfies SaveResult;
  }

  const { error } = await write(parsed.data, session);
  if (error) return { ok: false, error: error.show ? error.message : FAILED } satisfies SaveResult;

  revalidatePath(path);
  // Quase toda gravação muda algo que a ficha mostra: a pessoa, o passo, o histórico.
  revalidatePath(FICHA, "page");
  revalidatePath(PROCESS, "page");
  return { ok: true } satisfies SaveResult;
}

const clientSchema = z.object({
  name,
  phone: z.string().trim().max(40),
  detail: long,
  stage: z.string().trim().min(1).max(40),
  origin: short,
  // Sem o campo, o banco mantém o que está (ou, no cadastro novo, fica com quem cadastrou).
  responsibleId: id.nullable().optional(),
});

/** O nome do campo no banco. */
function toRow<T extends { responsibleId?: string | null }>({ responsibleId, ...data }: T) {
  return { ...data, ...(responsibleId !== undefined && { responsible_id: responsibleId }) };
}

const newClientSchema = clientSchema.extend({
  nextStep: z.string().trim().max(160).optional(),
  nextDue: day.optional(),
});

export async function addClient(input: z.input<typeof newClientSchema>): Promise<SaveResult> {
  return save(newClientSchema, input, "/dashboard/clientes", async (data, { db, account }) => {
    const { nextStep, nextDue, ...person } = data;
    const row = { ...toRow(person), company_id: account.companyId };
    if (!nextStep) return db.from("clients").insert(row);

    const added = await db.from("clients").insert(row).select("id").single();
    if (added.error) return added;
    const task = { title: nextStep, due_date: nextDue, client_id: added.data.id, company_id: account.companyId };
    const step = await db.from("tasks").insert(task);
    // Sem o passo, desfaz o cadastro: tentar de novo não pode criar a pessoa duas vezes.
    if (step.error) await db.from("clients").delete().eq("id", added.data.id);
    return step;
  });
}

/** A tela manda a planilha em partes deste tamanho. */
const batch = <T extends z.ZodType>(item: T) => z.array(item).min(1).max(200);

/** A lista mostra os mais novos primeiro: microssegundos decrescentes mantêm a ordem da planilha. */
function inSheetOrder() {
  const now = new Date().toISOString().slice(0, -1);
  return (index: number) => `${now}${String(999 - index).padStart(3, "0")}Z`;
}

const importClientsSchema = batch(clientSchema.extend({ note: z.string().trim().max(1000).optional() }));

/** Cadastra as pessoas de uma planilha. As anotações vão para o histórico de cada uma. */
export async function importClients(input: z.input<typeof importClientsSchema>): Promise<SaveResult> {
  return save(importClientsSchema, input, "/dashboard/clientes", async (people, { db, account }) => {
    const createdAt = inSheetOrder();
    const rows = people.map(({ note, responsibleId, ...person }, index) => ({
      ...person,
      id: crypto.randomUUID(),
      company_id: account.companyId,
      // Todas as linhas com a coluna preenchida: na falta dela o banco gravaria vazio para as outras.
      responsible_id: responsibleId ?? account.userId,
      created_at: createdAt(index),
    }));
    const added = await db.from("clients").insert(rows);
    if (added.error) return added;

    const day = todayInBrazil();
    const notes = people.flatMap(({ note }, index) =>
      note
        ? [
            {
              client_id: rows[index].id,
              kind: "anotacao" as const,
              body: note,
              happened_on: day,
              company_id: account.companyId,
            },
          ]
        : [],
    );
    if (notes.length === 0) return added;
    const noted = await db.from("client_notes").insert(notes);
    // Sem as anotações, desfaz a parte: tentar de novo não pode criar as pessoas duas vezes.
    if (noted.error) {
      await db
        .from("clients")
        .delete()
        .in(
          "id",
          rows.map((row) => row.id),
        );
    }
    return noted;
  });
}

const clientUpdateSchema = clientSchema.extend({ id });

export async function updateClient(input: z.input<typeof clientUpdateSchema>): Promise<SaveResult> {
  return save(clientUpdateSchema, input, "/dashboard/clientes", ({ id: clientId, ...data }, { db }) =>
    db.from("clients").update(toRow(data)).eq("id", clientId),
  );
}

const moveSchema = z.object({ id, stage: z.string().trim().min(1).max(40) });

/** Muda a etapa pelo funil. */
export async function moveClient(input: z.input<typeof moveSchema>): Promise<SaveResult> {
  return save(moveSchema, input, "/dashboard/crm", (data, { db }) =>
    db.from("clients").update({ stage: data.stage }).eq("id", data.id),
  );
}

const lostSchema = z.object({
  id,
  reason: z.string().trim().min(1).max(60),
  detail: z.string().trim().max(500),
  /** Conclui as tarefas em aberto da pessoa, para não ficarem atrasadas. */
  closeSteps: z.boolean(),
});

/** Tira a pessoa do funil, com o motivo anotado no histórico. Nada é apagado. */
export async function markLost(input: z.input<typeof lostSchema>): Promise<SaveResult> {
  return save(lostSchema, input, "/dashboard/clientes", async (data, { db, account }) => {
    const today = todayInBrazil();
    const lost = await db.from("clients").update({ lost_on: today, lost_reason: data.reason }).eq("id", data.id);
    if (lost.error) return lost;
    const note = await db.from("client_notes").insert({
      client_id: data.id,
      kind: "anotacao",
      body: lostNote(data.reason, data.detail),
      happened_on: today,
      company_id: account.companyId,
    });
    if (note.error || !data.closeSteps) return note;
    return db.from("tasks").update({ done_at: new Date().toISOString() }).eq("client_id", data.id).is("done_at", null);
  });
}

/** Volta a pessoa para o funil, na etapa em que estava. */
export async function reopenClient(clientId: string): Promise<SaveResult> {
  return save(id, clientId, "/dashboard/clientes", async (data, { db, account }) => {
    const back = await db.from("clients").update({ lost_on: null, lost_reason: "" }).eq("id", data);
    if (back.error) return back;
    return db.from("client_notes").insert({
      client_id: data,
      kind: "anotacao",
      body: "Voltou para o funil.",
      happened_on: todayInBrazil(),
      company_id: account.companyId,
    });
  });
}

export async function deleteClient(clientId: string): Promise<SaveResult> {
  return save(id, clientId, "/dashboard/clientes", (data, { db }) => db.from("clients").delete().eq("id", data));
}

const chargeSchema = z.object({ person: name, description: long, value: money, due: day });

export async function addCharge(input: z.input<typeof chargeSchema>): Promise<SaveResult> {
  return save(chargeSchema, input, "/dashboard/cobrancas", (data, { db, account }) => {
    const { due, description, ...charge } = data;
    const row = { ...charge, description: description || "Cobrança", due_date: due, company_id: account.companyId };
    return db.from("charges").insert(row);
  });
}

export async function payCharge(chargeId: string): Promise<SaveResult> {
  return save(id, chargeId, "/dashboard/cobrancas", (data, { db }) =>
    db.from("charges").update({ paid_at: new Date().toISOString() }).eq("id", data),
  );
}

const catalogSchema = z.object({
  kind: catalogKind,
  id: id.optional(),
  name,
  category: short,
  detail: short,
  price: money,
});

export async function saveCatalogItem(input: z.input<typeof catalogSchema>): Promise<SaveResult> {
  return save(catalogSchema, input, `/dashboard/${input.kind}`, (data, { db, account }) => {
    const { id: itemId, ...item } = data;
    if (itemId) return db.from("catalog_items").update(item).eq("id", itemId);
    return db.from("catalog_items").insert({ ...item, company_id: account.companyId });
  });
}

const activeSchema = z.object({ kind: catalogKind, id, active: z.boolean() });

export async function setCatalogItemActive(input: z.input<typeof activeSchema>): Promise<SaveResult> {
  return save(activeSchema, input, `/dashboard/${input.kind}`, (data, { db }) =>
    db.from("catalog_items").update({ active: data.active }).eq("id", data.id),
  );
}

const ticketSchema = z.object({ kind: boardKind, person: name, description: long, value: amount });

export async function addTicket(input: z.input<typeof ticketSchema>): Promise<SaveResult> {
  return save(ticketSchema, input, `/dashboard/${input.kind}`, (data, { db, account }) => {
    const description = data.description || "Sem descrição";
    return db.from("tickets").insert({ ...data, description, company_id: account.companyId });
  });
}

const stageSchema = z.object({ kind: boardKind, id, stage: z.number().int().min(0).max(3) });

export async function moveTicket(input: z.input<typeof stageSchema>): Promise<SaveResult> {
  return save(stageSchema, input, `/dashboard/${input.kind}`, (data, { db }) =>
    db.from("tickets").update({ stage: data.stage }).eq("id", data.id),
  );
}

const eventSchema = z.object({
  kind: agendaKind,
  subject: z.string().trim().min(1).max(80),
  person: name,
  startsAt: z.iso.datetime(),
});

export async function addEvent(input: z.input<typeof eventSchema>): Promise<SaveResult> {
  let warning: string | undefined;
  const result = await save(eventSchema, input, `/dashboard/${input.kind}`, async (data, session) => {
    const { startsAt, ...event } = data;
    const row = { ...event, starts_at: startsAt, company_id: session.account.companyId };
    const added = await session.db.from("events").insert(row).select("id").single();
    if (!added.error) warning = await syncAgenda(session, { put: { ...event, id: added.data.id, startsAt } });
    return added;
  });
  return result.ok ? { ...result, warning } : result;
}

const moveEventSchema = z.object({ kind: agendaKind, id, startsAt: z.iso.datetime() });

/** Remarca o compromisso para outro dia ou hora. */
export async function moveEvent(input: z.input<typeof moveEventSchema>): Promise<SaveResult> {
  let warning: string | undefined;
  const result = await save(moveEventSchema, input, `/dashboard/${input.kind}`, async (data, session) => {
    const moved = await session.db
      .from("events")
      .update({ starts_at: data.startsAt })
      .eq("id", data.id)
      .eq("kind", data.kind)
      .select("subject, person")
      .single();
    if (!moved.error) {
      const event = { id: data.id, subject: moved.data.subject, person: moved.data.person, startsAt: data.startsAt };
      warning = await syncAgenda(session, { put: event });
    }
    return moved;
  });
  return result.ok ? { ...result, warning } : result;
}

const removeEventSchema = z.object({ kind: agendaKind, id });

export async function deleteEvent(input: z.input<typeof removeEventSchema>): Promise<SaveResult> {
  let warning: string | undefined;
  const result = await save(removeEventSchema, input, `/dashboard/${input.kind}`, async (data, session) => {
    const removed = await session.db.from("events").delete().eq("id", data.id).select("id");
    // Só tira do Google o que saiu mesmo daqui.
    if (removed.data?.length) warning = await syncAgenda(session, { remove: data.id });
    return removed;
  });
  return result.ok ? { ...result, warning } : result;
}

const recordSchema = z.object({
  kind: recordKind,
  name: z.string().trim().min(1).max(160),
  detail: long,
  status: z.string().trim().min(1).max(40),
  value: money.optional(),
  due: day.optional(),
  deal: z.enum(["venda", "aluguel"]).optional(),
  // Número e vara só nos processos; o processo do prazo só nos prazos.
  caseNumber: z.string().trim().max(40).optional(),
  court: z.string().trim().max(160).optional(),
  processId: id.optional(),
});

export async function addRecord(input: z.input<typeof recordSchema>): Promise<SaveResult> {
  return save(recordSchema, input, `/dashboard/${input.kind}`, (data, { db, account }) => {
    const { due, caseNumber, court, processId, ...record } = data;
    return db.from("records").insert({
      ...record,
      due_date: due,
      company_id: account.companyId,
      // Só vão quando preenchidos, para os outros cadastros não dependerem destas colunas.
      ...(record.kind === "processos" && caseNumber && { case_number: caseNumber }),
      ...(record.kind === "processos" && court && { court }),
      ...(record.kind === "prazos" && processId && { process_id: processId }),
    });
  });
}

const importPropertiesSchema = batch(
  recordSchema.pick({ name: true, detail: true, status: true, value: true, deal: true }),
);

/** Cadastra os imóveis de uma planilha. */
export async function importProperties(input: z.input<typeof importPropertiesSchema>): Promise<SaveResult> {
  return save(importPropertiesSchema, input, "/dashboard/imoveis", (properties, { db, account }) => {
    const createdAt = inSheetOrder();
    const rows = properties.map((property, index) => ({
      ...property,
      value: property.value ?? null,
      kind: "imoveis" as const,
      company_id: account.companyId,
      created_at: createdAt(index),
    }));
    return db.from("records").insert(rows);
  });
}

const recordUpdateSchema = recordSchema.extend({ id });

export async function updateRecord(input: z.input<typeof recordUpdateSchema>): Promise<SaveResult> {
  return save(recordUpdateSchema, input, `/dashboard/${input.kind}`, (data, { db }) => {
    const { id: recordId, kind, due, value, deal, caseNumber, court, processId, ...record } = data;
    // Campo apagado no formulário é apagado no banco.
    const row = {
      ...record,
      due_date: due ?? null,
      value: value ?? null,
      deal: deal ?? null,
      ...(kind === "processos" && { case_number: caseNumber || null, court: court || null }),
      ...(kind === "prazos" && { process_id: processId ?? null }),
    };
    return db.from("records").update(row).eq("id", recordId).eq("kind", kind);
  });
}

const removeRecordSchema = z.object({ kind: recordKind, id });

export async function deleteRecord(input: z.input<typeof removeRecordSchema>): Promise<SaveResult> {
  return save(removeRecordSchema, input, `/dashboard/${input.kind}`, async (data, { db }) => {
    // As linhas das fotos saem junto com o imóvel no banco; os arquivos precisam sair daqui.
    const photos = await db.from("record_photos").select("path").eq("record_id", data.id);
    const removed = await db.from("records").delete().eq("id", data.id).eq("kind", data.kind);
    if (!removed.error && photos.data?.length) {
      await db.storage.from(PHOTOS_BUCKET).remove(photos.data.map((photo) => photo.path));
    }
    return removed;
  });
}

const statusSchema = z.object({ kind: recordKind, id, status: z.string().trim().min(1).max(40) });

export async function setRecordStatus(input: z.input<typeof statusSchema>): Promise<SaveResult> {
  return save(statusSchema, input, `/dashboard/${input.kind}`, (data, { db }) =>
    db.from("records").update({ status: data.status }).eq("id", data.id),
  );
}

const processNoteSchema = z.object({ recordId: id, body: z.string().trim().min(1).max(1000), day });

/** Um andamento anotado à mão no processo. */
export async function addProcessNote(input: z.input<typeof processNoteSchema>): Promise<SaveResult> {
  return save(
    processNoteSchema,
    input,
    "/dashboard/processos",
    ({ recordId, body, day: happenedOn }, { db, account }) =>
      db
        .from("record_notes")
        .insert({ record_id: recordId, body, happened_on: happenedOn, company_id: account.companyId }),
  );
}

const removeNoteSchema = z.object({ id });

export async function deleteProcessNote(input: z.input<typeof removeNoteSchema>): Promise<SaveResult> {
  return save(removeNoteSchema, input, "/dashboard/processos", ({ id: noteId }, { db }) =>
    db.from("record_notes").delete().eq("id", noteId),
  );
}

const companySchema = z.object({
  name: name.optional(),
  segment: z.enum(SEGMENTS.map((segment) => segment.id) as [SegmentId, ...SegmentId[]]),
  teamSize: z.enum(TEAM_SIZES.map((size) => size.id) as [string, ...string[]]).nullable(),
});

const productsSchema = z.array(z.enum(PRODUCT_IDS)).min(1).max(PRODUCT_IDS.length);

/** CRM, Caixa de Entrada ou os dois. Muda o que aparece no menu; nenhum cadastro é apagado. */
export async function saveProducts(products: ProductId[]): Promise<SaveResult> {
  const write = async (data: ProductId[], { supabase, account }: Session) => {
    if (account.role !== "owner") return { error: { message: ONLY_OWNER_COMPANY, show: true } };
    const locked = await unlockSettings();
    if (locked) return { error: { message: locked, show: true } };
    return supabase.from("companies").update({ products: data }).eq("id", account.companyId);
  };
  const session = await getSession();
  const result = await save(productsSchema, products, "/dashboard", write, { evenWhenOverdue: true });
  if (result.ok && session) {
    await mirrorCompany(session.account.companyId);
    revalidatePath("/dashboard", "layout");
  }
  return result;
}

/** Segmento, equipe e nome da empresa, escolhidos nas boas-vindas, em Configurações ou nas telas de módulo. */
export async function saveCompany(input: z.input<typeof companySchema>): Promise<SaveResult> {
  const write = async (data: z.infer<typeof companySchema>, { supabase, account }: Session) => {
    // O banco já recusa quem não é dono, mas sem avisar: a tela diria que salvou.
    if (account.role !== "owner") return { error: { message: ONLY_OWNER_COMPANY, show: true } };
    const refusal = await unlockSettings();
    if (refusal) return { error: { message: refusal, show: true } };
    // Segmento já escolhido, ou o do desenvolvedor: só o administrador troca.
    const locked = isSegmentFixed(account.segment) || data.segment === DEVELOPER_SEGMENT;
    if (data.segment !== account.segment && locked) {
      const cookieStore = await cookies();
      const admin = isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value) ? createAdminClient() : null;
      if (!admin) return { error: { message: SEGMENT_FIXED, show: true } };
      // O administrador troca com a chave do servidor: o banco não deixa o dono.
      const moved = await admin.from("companies").update({ segment: data.segment }).eq("id", account.companyId);
      if (moved.error) return moved;
    }
    const values = { segment: data.segment, team_size: data.teamSize, ...(data.name && { name: data.name }) };
    return supabase.from("companies").update(values).eq("id", account.companyId);
  };
  // Lido antes de gravar, para saber se o segmento mudou.
  const before = await getSession();
  const result = await save(companySchema, input, "/dashboard", write, { evenWhenOverdue: true });
  if (result.ok) {
    await setCompanyCookies(input.segment, input.teamSize);
    if (before) {
      await mirrorCompany(before.account.companyId);
      await prepareSamples(before, input.segment, input.teamSize);
      revalidatePath("/dashboard", "layout");
    }
  }
  return result;
}

const profileSchema = z.string().trim().min(1).max(60);

export async function saveDisplayName(value: string): Promise<SaveResult> {
  const write = async (data: string, { supabase, account }: Session) => {
    const locked = await unlockSettings();
    if (locked) return { error: { message: locked, show: true } };
    const { error } = await supabase.auth.updateUser({ data: { name: data } });
    // O nome aparece na equipe, que o projeto do cliente espelha.
    if (!error) await mirrorCompany(account.companyId);
    return { error };
  };
  return save(profileSchema, value, "/dashboard/profile", write, { evenWhenOverdue: true });
}

const taskSchema = z.object({
  title: z.string().trim().min(1).max(160),
  due: day.optional(),
  /** A pessoa de quem a tarefa é o próximo passo. */
  clientId: id.optional(),
});

export async function addTask(input: z.input<typeof taskSchema>): Promise<SaveResult> {
  return save(taskSchema, input, "/dashboard/tasks", (data, { db, account }) => {
    const { title, due, clientId } = data;
    // Sem pessoa, a coluna nem vai no pedido.
    const row = { title, due_date: due, client_id: clientId, company_id: account.companyId };
    return db.from("tasks").insert(row);
  });
}

const doneSchema = z.object({ id, done: z.boolean() });

export async function setTaskDone(input: z.input<typeof doneSchema>): Promise<SaveResult> {
  return save(doneSchema, input, "/dashboard/tasks", (data, { db }) =>
    db
      .from("tasks")
      .update({ done_at: data.done ? new Date().toISOString() : null })
      .eq("id", data.id),
  );
}

export async function deleteTask(taskId: string): Promise<SaveResult> {
  return save(id, taskId, "/dashboard/tasks", (data, { db }) => db.from("tasks").delete().eq("id", data));
}

const noteSchema = z
  .object({
    clientId: id,
    kind: z.enum(["whatsapp", "ligacao", "pessoalmente", "email", "anotacao"]),
    body: z.string().trim().max(1000),
    day,
  })
  .refine((note) => note.kind !== "anotacao" || note.body.length > 0)
  .refine((note) => note.day <= todayInBrazil());

/** Registra um contato ou uma anotação na ficha. O banco atualiza o último contato. */
export async function addNote(input: z.input<typeof noteSchema>): Promise<SaveResult> {
  return save(noteSchema, input, "/dashboard/clientes", (data, { db, account }) =>
    db.from("client_notes").insert({
      client_id: data.clientId,
      kind: data.kind,
      body: data.body,
      happened_on: data.day,
      company_id: account.companyId,
    }),
  );
}

export async function deleteNote(noteId: string): Promise<SaveResult> {
  return save(id, noteId, "/dashboard/clientes", (data, { db }) => db.from("client_notes").delete().eq("id", data));
}
