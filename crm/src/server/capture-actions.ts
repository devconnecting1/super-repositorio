"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { z } from "zod";

import { todayInBrazil } from "@/lib/brazil-date";
import { CAPTURE_MESSAGE_MAX, CAPTURE_ORIGIN, CAPTURE_TOKEN } from "@/lib/capture";
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";
import { brazilWhatsApp, firstName } from "@/lib/whatsapp";
import { reportWarning } from "@/server/errors/watch";

import { type CaptureTarget, findCapture } from "./capture";
import { dataAdmin } from "./client-project/data";
import type { SaveResult } from "./data-actions";
import { getSession, type Session } from "./session";
import { createHmac } from "node:crypto";

const HOUR = 60 * 60 * 1000;
/** Freio contra envios em massa: por aparelho em uma hora, e por empresa em um dia. */
const MAX_PER_VISITOR = 5;
const MAX_PER_COMPANY = 100;

const FAILED = "Não consegui salvar. Tente de novo.";
const NOT_SENT = "Não consegui enviar. Tente de novo.";

type Write = PromiseLike<{ error: { message: string } | null }>;

/** Só o dono mexe no link. O banco cobra a mesma regra. */
async function asOwner(write: (session: Session) => Write): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão terminou. Entre de novo para salvar." };
  if (session.account.role !== "owner") return { ok: false, error: "Só o dono da conta muda o link." };

  const { error } = await write(session);
  if (error) return { ok: false, error: FAILED };
  revalidatePath("/dashboard/clientes");
  return { ok: true };
}

export async function createCaptureLink(): Promise<SaveResult> {
  return asOwner(({ supabase, account }) => supabase.from("capture_links").insert({ company_id: account.companyId }));
}

export async function setCaptureActive(active: boolean): Promise<SaveResult> {
  const parsed = z.boolean().safeParse(active);
  if (!parsed.success) return { ok: false, error: FAILED };
  return asOwner(({ supabase, account }) =>
    supabase.from("capture_links").update({ active: parsed.data }).eq("company_id", account.companyId),
  );
}

/** Um endereço novo; o antigo para de funcionar. */
export async function renewCaptureLink(): Promise<SaveResult> {
  return asOwner(async ({ supabase, account }) => {
    const removed = await supabase.from("capture_links").delete().eq("company_id", account.companyId);
    if (removed.error) return removed;
    return supabase.from("capture_links").insert({ company_id: account.companyId });
  });
}

const sendSchema = z.object({
  token: z.string().regex(CAPTURE_TOKEN),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40),
  message: z.string().trim().max(CAPTURE_MESSAGE_MAX),
  /** Campo escondido: gente não vê, robô preenche. */
  website: z.string().max(200),
});

/** O formulário público. Sem login: confere o link, segura o excesso e grava com a chave secreta. */
export async function sendCapture(input: z.input<typeof sendSchema>): Promise<SaveResult> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira os campos e tente de novo." };
  const { token, name, phone, message, website } = parsed.data;
  // Para o robô parece que deu certo.
  if (website) return { ok: true };

  const number = brazilWhatsApp(phone);
  if (!number) return { ok: false, error: "Confira o WhatsApp: DDD e número." };

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: NOT_SENT };

  try {
    const target = await findCapture(token);
    if (!target) return { ok: false, error: "Este link não está mais ativo." };
    if (!(await allow(admin, target.companyId))) {
      return { ok: false, error: "Muitos envios seguidos. Tente de novo mais tarde." };
    }
    const data = await dataAdmin(target.companyId);
    if (!data) return { ok: false, error: NOT_SENT };
    await keep(data, target, { name, number, message });
    return { ok: true };
  } catch (error) {
    reportWarning("captação: não consegui guardar o envio", error);
    return { ok: false, error: NOT_SENT };
  }
}

function check<T extends { error: { message: string } | null }>(result: T) {
  if (result.error) throw new Error(result.error.message);
  return result;
}

/** Conta o envio. O IP vira um resumo com a chave secreta: não dá para voltar ao número. */
async function allow(admin: SupabaseAdmin, companyId: string) {
  // A Vercel preenche este cabeçalho com o endereço de quem chamou.
  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const ipHash = createHmac("sha256", secret).update(forwarded.split(",")[0].trim()).digest("hex");
  const since = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();
  const count = () =>
    admin.from("capture_hits").select("id", { count: "exact", head: true }).eq("company_id", companyId);

  const [visitor, company] = await Promise.all([
    count().eq("ip_hash", ipHash).gte("created_at", since(1)).then(check),
    count().gte("created_at", since(24)).then(check),
  ]);
  if ((visitor.count ?? 0) >= MAX_PER_VISITOR || (company.count ?? 0) >= MAX_PER_COMPANY) return false;

  check(await admin.from("capture_hits").insert({ company_id: companyId, ip_hash: ipHash }));
  // O que passou de dois dias não entra mais em nenhuma conta.
  check(await admin.from("capture_hits").delete().eq("company_id", companyId).lt("created_at", since(48)));
  return true;
}

interface Lead {
  name: string;
  number: string;
  message: string;
}

/** (21) 90000-0000, como os cadastros feitos à mão. */
function formatPhone(number: string) {
  const local = number.slice(2);
  return `(${local.slice(0, 2)}) ${local.slice(2, -4)}-${local.slice(-4)}`;
}

/** Quem já está cadastrado ganha uma anotação; quem é novo entra no começo do funil. Nos dois, fica a tarefa. */
async function keep(admin: SupabaseAdmin, { companyId, segment }: CaptureTarget, { name, number, message }: Lead) {
  const today = todayInBrazil();
  const similar = check(
    await admin
      .from("clients")
      .select("id, phone")
      .eq("company_id", companyId)
      .ilike("phone", `%${number.slice(-4)}`),
  );
  let clientId = similar.data?.find((person) => brazilWhatsApp(person.phone) === number)?.id;

  if (clientId) {
    const body = `Preencheu o link de captação de novo, como "${name}".${message ? ` Escreveu: ${message}` : ""}`;
    check(
      await admin
        .from("client_notes")
        .insert({ company_id: companyId, client_id: clientId, kind: "anotacao", body, happened_on: today }),
    );
  } else {
    const owner = check(
      await admin
        .from("company_members")
        .select("user_id")
        .eq("company_id", companyId)
        .eq("role", "owner")
        .maybeSingle(),
    );
    const added = check(
      await admin
        .from("clients")
        .insert({
          company_id: companyId,
          name,
          phone: formatPhone(number),
          detail: message,
          stage: segment.stages[0],
          origin: CAPTURE_ORIGIN,
          responsible_id: owner.data?.user_id ?? null,
        })
        .select("id")
        .single(),
    );
    clientId = added.data?.id;
  }
  if (!clientId) throw new Error("cadastro sem identificador");

  // Uma tarefa em aberto por pessoa: mandar de novo não enche a lista.
  const title = `Responder ${firstName(name)} (link de captação)`.slice(0, 160);
  const open = check(
    await admin
      .from("tasks")
      .select("id")
      .eq("company_id", companyId)
      .eq("client_id", clientId)
      .is("done_at", null)
      .ilike("title", "Responder %(link de captação)")
      .limit(1),
  );
  if (open.data?.length) return;
  check(await admin.from("tasks").insert({ company_id: companyId, client_id: clientId, title, due_date: today }));
}
