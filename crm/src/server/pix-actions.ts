"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { DEVELOPER_SEGMENT } from "@/data/segments";
import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { normalizeKey, PIX_CITY_MAX, PIX_HOLDER_MAX, PIX_KEY_KINDS, type PixKeyKind, pixText } from "@/lib/pix";
import { reportWarning } from "@/server/errors/watch";

import { isOwner } from "./billing/page-data";
import { planRefusal } from "./billing/plan";
import { getOverdueDays, readOnlyMessage } from "./billing/state";
import type { SaveResult } from "./data-actions";
import { getSession, type Session } from "./session";
import { unlockSettings } from "./settings-lock";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const ONLY_OWNER = "Só o dono da conta pode mexer na chave PIX.";
const FAILED = "Não consegui salvar. Tente de novo.";

type Context = { error: string } | { session: Session };

/** Só o dono mexe na chave: quem troca a chave desvia o dinheiro. O banco também confere (RLS). */
async function ownerContext(): Promise<Context> {
  const session = await getSession();
  if (!session) return { error: NO_SESSION };
  if (!(await isOwner(session))) return { error: ONLY_OWNER };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { error: await readOnlyMessage() };
  // A chave do desenvolvedor recebe as mensalidades: na conta dele, trocar ou apagar pede o código.
  const locked = await unlockSettings();
  if (locked) return { error: locked };
  return { session };
}

/** A chave do desenvolvedor abre a assinatura: as páginas públicas, montadas antes, precisam refazer. */
function refresh(session: Session) {
  revalidatePath("/dashboard", "layout");
  if (session.account.segment !== DEVELOPER_SEGMENT) return;
  revalidatePath("/");
  revalidatePath("/precos");
}

const schema = z.object({
  kind: z.enum(PIX_KEY_KINDS.map((item) => item.id) as [PixKeyKind, ...PixKeyKind[]]),
  key: z.string().trim().min(1).max(120),
  holder: z.string().trim().min(1).max(60),
  city: z.string().trim().min(1).max(60),
});

export async function savePixKey(input: z.input<typeof schema>): Promise<SaveResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Preencha a chave, o nome e a cidade." };
  const current = await ownerContext();
  if ("error" in current) return { ok: false, error: current.error };
  const refusal = await planRefusal("cobranca");
  if (refusal) return { ok: false, error: refusal };

  const { session } = current;
  const { kind } = parsed.data;
  const key = normalizeKey(kind, parsed.data.key);
  if (!key) return { ok: false, error: "A chave não confere com o tipo escolhido. Digite como está no seu banco." };
  const holder = pixText(parsed.data.holder, PIX_HOLDER_MAX);
  const city = pixText(parsed.data.city, PIX_CITY_MAX);
  if (!holder || !city) return { ok: false, error: "Use letras no nome e na cidade." };

  const saved = await session.db
    .from("pix_keys")
    .upsert({ company_id: session.account.companyId, kind, key, holder, city, updated_at: new Date().toISOString() });
  if (saved.error) {
    reportWarning("PIX: não consegui salvar a chave", saved.error);
    return { ok: false, error: FAILED };
  }
  refresh(session);
  return { ok: true };
}

export async function removePixKey(): Promise<SaveResult> {
  const current = await ownerContext();
  if ("error" in current) return { ok: false, error: current.error };
  const { session } = current;
  const removed = await session.db.from("pix_keys").delete().eq("company_id", session.account.companyId);
  if (removed.error) return { ok: false, error: FAILED };
  refresh(session);
  return { ok: true };
}
