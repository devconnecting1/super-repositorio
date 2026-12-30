"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { MODULES } from "@/data/modules";
import { ALWAYS_ON } from "@/lib/access";

import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { unlockSettings } from "./settings-lock";

// Só entram endereços que existem no menu, e nunca os que ficam sempre ligados.
const SCREENS = [...new Set(Object.values(MODULES).flatMap(({ url }) => (url && !ALWAYS_ON.has(url) ? [url] : [])))];
const hiddenSchema = z.array(z.enum(SCREENS)).max(40);

/** O que a empresa não quer no menu. Só o dono muda. */
export async function saveHiddenModules(hidden: string[]): Promise<SaveResult> {
  const parsed = hiddenSchema.safeParse(hidden);
  if (!parsed.success) return { ok: false, error: "Confira os módulos e tente de novo." };

  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão terminou. Entre de novo." };
  // O banco também barra, mas sem avisar: a tela diria que salvou.
  if (session.account.role !== "owner") return { ok: false, error: "Só o dono da conta muda os módulos." };
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };

  const { error } = await session.supabase
    .from("companies")
    .update({ hidden_modules: parsed.data })
    .eq("id", session.account.companyId);
  if (error) return { ok: false, error: "Não consegui salvar. Tente de novo." };

  await mirrorCompany(session.account.companyId);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
