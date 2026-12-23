"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { SEGMENTS, type SegmentId, TEAM_SIZES } from "@/data/segments";

import { setCompanyCookies } from "./company-cookies";
import { getSession, type Session } from "./session";

export type SaveResult = { ok: true } | { ok: false; error: string };

const NO_SESSION = "Sua sessão terminou. Entre de novo para salvar.";
const INVALID = "Confira os campos e tente de novo.";
const FAILED = "Não consegui salvar. Tente de novo.";

const id = z.uuid();
const name = z.string().trim().min(1).max(120);
const short = z.string().trim().max(60);
const long = z.string().trim().max(200);
const money = z.number().positive().max(9_999_999_999);
const amount = z.number().min(0).max(9_999_999_999);
const day = z.iso.date();

const catalogKind = z.enum(["cardapio", "servicos", "planos"]);
const boardKind = z.enum(["pedidos", "orcamentos", "ordens", "chamados"]);
const agendaKind = z.enum(["atendimentos", "visitas"]);
const recordKind = z.enum(["matriculas", "turmas", "processos", "prazos", "imoveis", "contratos"]);

type Write = (session: Session) => PromiseLike<{ error: { message: string } | null }>;

/** Confere a sessão e os campos, grava e atualiza a tela. O banco só deixa mexer na própria empresa. */
async function save<T>(schema: z.ZodType<T>, input: unknown, path: string, write: (data: T) => Write) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID } satisfies SaveResult;

  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION } satisfies SaveResult;

  const { error } = await write(parsed.data)(session);
  if (error) return { ok: false, error: FAILED } satisfies SaveResult;

  revalidatePath(path);
  return { ok: true } satisfies SaveResult;
}

const clientSchema = z.object({
  name,
  phone: z.string().trim().max(40),
  detail: long,
  stage: z.string().trim().min(1).max(40),
  origin: short,
});

export async function addClient(input: z.input<typeof clientSchema>): Promise<SaveResult> {
  return save(clientSchema, input, "/dashboard/clientes", (data) => ({ supabase, account }) =>
    supabase.from("clients").insert({ ...data, company_id: account.companyId }),
  );
}

const chargeSchema = z.object({ person: name, description: long, value: money, due: day });

export async function addCharge(input: z.input<typeof chargeSchema>): Promise<SaveResult> {
  return save(chargeSchema, input, "/dashboard/cobrancas", ({ due, description, ...data }) => ({ supabase, account }) =>
    supabase
      .from("charges")
      .insert({ ...data, description: description || "Cobrança", due_date: due, company_id: account.companyId }),
  );
}

export async function payCharge(chargeId: string): Promise<SaveResult> {
  return save(id, chargeId, "/dashboard/cobrancas", (data) => ({ supabase }) =>
    supabase.from("charges").update({ paid_at: new Date().toISOString() }).eq("id", data),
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
  const path = `/dashboard/${input.kind}`;
  return save(catalogSchema, input, path, ({ id: itemId, ...data }) => ({ supabase, account }) => {
    if (itemId) return supabase.from("catalog_items").update(data).eq("id", itemId);
    return supabase.from("catalog_items").insert({ ...data, company_id: account.companyId });
  });
}

const activeSchema = z.object({ kind: catalogKind, id, active: z.boolean() });

export async function setCatalogItemActive(input: z.input<typeof activeSchema>): Promise<SaveResult> {
  return save(activeSchema, input, `/dashboard/${input.kind}`, (data) => ({ supabase }) =>
    supabase.from("catalog_items").update({ active: data.active }).eq("id", data.id),
  );
}

const ticketSchema = z.object({ kind: boardKind, person: name, description: long, value: amount });

export async function addTicket(input: z.input<typeof ticketSchema>): Promise<SaveResult> {
  return save(ticketSchema, input, `/dashboard/${input.kind}`, ({ description, ...data }) => ({ supabase, account }) =>
    supabase
      .from("tickets")
      .insert({ ...data, description: description || "Sem descrição", company_id: account.companyId }),
  );
}

const stageSchema = z.object({ kind: boardKind, id, stage: z.number().int().min(0).max(3) });

export async function moveTicket(input: z.input<typeof stageSchema>): Promise<SaveResult> {
  return save(stageSchema, input, `/dashboard/${input.kind}`, (data) => ({ supabase }) =>
    supabase.from("tickets").update({ stage: data.stage }).eq("id", data.id),
  );
}

const eventSchema = z.object({
  kind: agendaKind,
  subject: z.string().trim().min(1).max(80),
  person: name,
  startsAt: z.iso.datetime(),
});

export async function addEvent(input: z.input<typeof eventSchema>): Promise<SaveResult> {
  return save(eventSchema, input, `/dashboard/${input.kind}`, ({ startsAt, ...data }) => ({ supabase, account }) =>
    supabase.from("events").insert({ ...data, starts_at: startsAt, company_id: account.companyId }),
  );
}

const recordSchema = z.object({
  kind: recordKind,
  name: z.string().trim().min(1).max(160),
  detail: long,
  status: z.string().trim().min(1).max(40),
  value: money.optional(),
  due: day.optional(),
});

export async function addRecord(input: z.input<typeof recordSchema>): Promise<SaveResult> {
  return save(recordSchema, input, `/dashboard/${input.kind}`, ({ due, ...data }) => ({ supabase, account }) =>
    supabase.from("records").insert({ ...data, due_date: due, company_id: account.companyId }),
  );
}

const statusSchema = z.object({ kind: recordKind, id, status: z.string().trim().min(1).max(40) });

export async function setRecordStatus(input: z.input<typeof statusSchema>): Promise<SaveResult> {
  return save(statusSchema, input, `/dashboard/${input.kind}`, (data) => ({ supabase }) =>
    supabase.from("records").update({ status: data.status }).eq("id", data.id),
  );
}

const companySchema = z.object({
  segment: z.enum(SEGMENTS.map((segment) => segment.id) as [SegmentId, ...SegmentId[]]),
  teamSize: z.enum(TEAM_SIZES.map((size) => size.id) as [string, ...string[]]).nullable(),
});

/** Ramo e tamanho da equipe da empresa, escolhidos nas boas-vindas ou nas telas de módulo. */
export async function saveCompany(input: z.input<typeof companySchema>): Promise<SaveResult> {
  const result = await save(companySchema, input, "/dashboard", (data) => ({ supabase, account }) =>
    supabase.from("companies").update({ segment: data.segment, team_size: data.teamSize }).eq("id", account.companyId),
  );
  if (result.ok) await setCompanyCookies(input.segment, input.teamSize);
  return result;
}

const profileSchema = z.string().trim().min(1).max(60);

export async function saveDisplayName(value: string): Promise<SaveResult> {
  return save(profileSchema, value, "/dashboard/profile", (data) => async ({ supabase }) => {
    const { error } = await supabase.auth.updateUser({ data: { name: data } });
    return { error };
  });
}
