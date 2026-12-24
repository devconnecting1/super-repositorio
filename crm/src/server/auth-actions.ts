"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { z } from "zod";

import { APP_CONFIG } from "@/config/app-config";
import { PRESENTATION_COOKIE } from "@/lib/presentation";
import { SHORT_SESSION_COOKIE } from "@/lib/supabase/config";
import { createClient, type SupabaseServer } from "@/lib/supabase/server";

import { clearAdminView, clearCompanyCookies, setCompanyCookies } from "./company-cookies";
import { startTrial } from "./trial";

export type AuthResult =
  { ok: true; next: "painel" | "boas-vindas" | "confirmar-email" } | { ok: false; error: string };

const signUpSchema = z.object({
  name: z.string().trim().min(1).max(60),
  company: z.string().trim().min(1).max(120),
  email: z.email(),
  // 72 é o máximo que o Supabase aceita.
  password: z.string().min(6).max(72),
});

const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(72),
  remember: z.boolean(),
});

const GENERIC = "Não deu certo agora. Tente de novo em instantes.";
const INVALID = "Confira os campos e tente de novo.";
const UNAVAILABLE = "O acesso às contas está fora do ar. Fale pelo WhatsApp.";

/** Mensagens do Supabase em português. */
const ERRORS: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme o seu e-mail antes de entrar. Procure a mensagem na sua caixa de entrada.",
  user_already_exists: "Já existe uma conta com este e-mail. Entre com a sua senha.",
  email_exists: "Já existe uma conta com este e-mail. Entre com a sua senha.",
  weak_password: "Escolha uma senha mais forte.",
  over_email_send_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  email_address_not_authorized: "O cadastro por e-mail ainda não está liberado. Fale pelo WhatsApp.",
  email_address_invalid: "Este e-mail não é aceito. Use outro.",
  signup_disabled: "Novos cadastros estão desligados no momento.",
};

function fail(error: { code?: string }): AuthResult {
  return { ok: false, error: ERRORS[error.code ?? ""] ?? GENERIC };
}

async function rememberCompany(supabase: SupabaseServer) {
  // As regras do banco só devolvem a empresa de quem entrou.
  const { data } = await supabase.from("companies").select("segment, team_size").maybeSingle();
  if (data) await setCompanyCookies(data.segment, data.team_size);
}

export async function signUp(input: z.input<typeof signUpSchema>): Promise<AuthResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };

  const supabase = await createClient({ shortSession: false });
  if (!supabase) return { ok: false, error: UNAVAILABLE };

  const { name, company, email, password } = parsed.data;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name, company }, emailRedirectTo: new URL("/auth/confirm", APP_CONFIG.url).href },
  });
  if (error) return fail(error);
  if (data.user) await startTrial(data.user.id);
  if (!data.session) return { ok: true, next: "confirmar-email" };

  const cookieStore = await cookies();
  cookieStore.delete(SHORT_SESSION_COOKIE);
  cookieStore.delete(PRESENTATION_COOKIE);
  await clearAdminView();
  await rememberCompany(supabase);
  return { ok: true, next: "boas-vindas" };
}

export async function signIn(input: z.input<typeof signInSchema>): Promise<AuthResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };

  const { email, password, remember } = parsed.data;
  const supabase = await createClient({ shortSession: !remember });
  if (!supabase) return { ok: false, error: UNAVAILABLE };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(error);

  const cookieStore = await cookies();
  if (remember) cookieStore.delete(SHORT_SESSION_COOKIE);
  else cookieStore.set(SHORT_SESSION_COOKIE, "1", { path: "/", sameSite: "lax", httpOnly: true });
  cookieStore.delete(PRESENTATION_COOKIE);
  await clearAdminView();
  await rememberCompany(supabase);
  return { ok: true, next: "painel" };
}

export async function signOut() {
  const supabase = await createClient();
  // Só este aparelho sai; os outros continuam conectados.
  await supabase?.auth.signOut({ scope: "local" });
  const cookieStore = await cookies();
  cookieStore.delete(SHORT_SESSION_COOKIE);
  cookieStore.delete(PRESENTATION_COOKIE);
  await clearAdminView();
  await clearCompanyCookies();
  redirect("/auth/v2/login");
}
