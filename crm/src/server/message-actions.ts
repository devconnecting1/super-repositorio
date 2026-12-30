"use server";

import { revalidatePath } from "next/cache";

import { messagesSchema, type ReadyMessage } from "@/lib/messages";

import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { unlockSettings } from "./settings-lock";

const inputSchema = messagesSchema.nullable();

/** As mensagens prontas da empresa. null volta a usar as do segmento. Só o dono muda. */
export async function saveReadyMessages(messages: ReadyMessage[] | null): Promise<SaveResult> {
  const parsed = inputSchema.safeParse(messages);
  if (!parsed.success) return { ok: false, error: "Confira as mensagens e tente de novo." };

  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão terminou. Entre de novo." };
  // O banco também barra, mas sem avisar: a tela diria que salvou.
  if (session.account.role !== "owner") return { ok: false, error: "Só o dono da conta muda as mensagens." };
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };

  const { error } = await session.supabase
    .from("companies")
    .update({ ready_messages: parsed.data })
    .eq("id", session.account.companyId);
  if (error) return { ok: false, error: "Não consegui salvar. Tente de novo." };

  await mirrorCompany(session.account.companyId);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
