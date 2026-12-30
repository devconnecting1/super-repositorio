"use server";

import { cookies } from "next/headers";

import { z } from "zod";

import { newPassword, PASSWORD_MAX, weakPasswordMessage } from "@/lib/password";
import { PRESENTATION_COOKIE } from "@/lib/presentation";
import { createAdminClient } from "@/lib/supabase/admin";
import { SHORT_SESSION_COOKIE } from "@/lib/supabase/config";
import { createClient, type SupabaseServer } from "@/lib/supabase/server";
import { reportWarning } from "@/server/errors/watch";

import { DeletionRefused, eraseAccount } from "./account-deletion";
import { clearAdminView, clearCompanyCookies, keepAdminForNewAccount } from "./company-cookies";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { isSettingsLocked, SETTINGS_LOCKED } from "./settings-lock";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const INVALID = "Confira os campos e tente de novo.";
const FAILED = "Não consegui concluir. Tente de novo.";
const WRONG_PASSWORD = "A senha atual não está certa.";
const TOO_MANY = "Muitas tentativas. Espere um pouco e tente de novo.";

const currentPassword = z.string().min(1).max(PASSWORD_MAX);

/** Confere a senha de quem está conectado, entrando de novo com ela. Devolve o motivo quando não confere. */
async function confirmPassword(supabase: SupabaseServer, email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) return null;
  if (error.code === "invalid_credentials") return WRONG_PASSWORD;
  return error.code === "over_request_rate_limit" ? TOO_MANY : FAILED;
}

const changeSchema = z.object({ current: currentPassword, password: newPassword });

/** Troca a senha de quem está conectado e desconecta os outros aparelhos. */
export async function changePassword(input: z.input<typeof changeSchema>): Promise<SaveResult> {
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };
  const session = await getSession();
  const supabase = await createClient();
  if (!session || !supabase) return { ok: false, error: NO_SESSION };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };

  const { current, password } = parsed.data;
  const refused = await confirmPassword(supabase, session.account.email, current);
  if (refused) return { ok: false, error: refused };

  const { error } = await supabase.auth.updateUser({ password, current_password: current });
  if (error) {
    if (error.code === "weak_password") return { ok: false, error: weakPasswordMessage(error) };
    if (error.code === "same_password") return { ok: false, error: "A senha nova precisa ser diferente da atual." };
    return { ok: false, error: FAILED };
  }

  const others = await supabase.auth.signOut({ scope: "others" });
  return others.error
    ? { ok: true, warning: "Senha trocada, mas não consegui desconectar os outros aparelhos." }
    : { ok: true };
}

/** Encerra o acesso em todos os aparelhos, menos neste. */
export async function signOutOthers(): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };
  const { error } = await session.supabase.auth.signOut({ scope: "others" });
  return error ? { ok: false, error: FAILED } : { ok: true };
}

/** Encerra um aparelho da lista. O banco só aceita sessão da própria pessoa, e nunca a que está em uso. */
export async function endDevice(input: string): Promise<SaveResult> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };

  const { data, error } = await session.supabase.rpc("end_my_session", { target: parsed.data });
  if (error) {
    reportWarning("aparelhos: não consegui encerrar", error);
    return { ok: false, error: FAILED };
  }
  return data ? { ok: true } : { ok: false, error: "Este aparelho já não estava conectado." };
}

const deleteSchema = z.object({
  email: z.string().trim().max(320),
  password: currentPassword,
  understood: z.literal(true),
});

/** Exclusão definitiva, confirmada com o e-mail e a senha de quem está conectado. */
export async function deleteAccount(input: z.input<typeof deleteSchema>): Promise<SaveResult> {
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };
  // Na apresentação não há sessão: nada é apagado.
  const session = await getSession();
  const supabase = await createClient();
  if (!session || !supabase) return { ok: false, error: NO_SESSION };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };

  const { email, password } = parsed.data;
  if (email.toLowerCase() !== session.account.email.toLowerCase()) {
    return { ok: false, error: "O e-mail não é o desta conta." };
  }
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "A exclusão ainda não está liberada neste SIGRA. Fale pelo WhatsApp." };
  const refused = await confirmPassword(supabase, session.account.email, password);
  if (refused) return { ok: false, error: refused === WRONG_PASSWORD ? "A senha não está certa." : refused };

  try {
    await eraseAccount(admin, session.account);
  } catch (error) {
    if (error instanceof DeletionRefused) return { ok: false, error: error.message };
    reportWarning("exclusão: não consegui apagar a conta", error);
    return { ok: false, error: "Não consegui apagar a conta. Tente de novo ou fale pelo WhatsApp." };
  }

  // A conta não existe mais: limpa o acesso guardado neste navegador.
  await supabase.auth.signOut({ scope: "local" });
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) if (name.startsWith("sb-")) cookieStore.delete(name);
  cookieStore.delete(SHORT_SESSION_COOKIE);
  cookieStore.delete(PRESENTATION_COOKIE);
  await keepAdminForNewAccount(session.account.email);
  await clearAdminView();
  await clearCompanyCookies();
  return { ok: true };
}
