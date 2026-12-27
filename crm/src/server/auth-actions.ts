"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { z } from "zod";

import { APP_CONFIG } from "@/config/app-config";
import { NEW_PASSWORD_PATH } from "@/lib/auth-paths";
import { newPassword, weakPasswordMessage } from "@/lib/password";
import { PRESENTATION_COOKIE } from "@/lib/presentation";
import { SHORT_SESSION_COOKIE } from "@/lib/supabase/config";
import { createClient, type SupabaseServer } from "@/lib/supabase/server";

import { clearAdminView, clearCompanyCookies, restoreAdminView, setCompanyCookies } from "./company-cookies";
import { startTrial } from "./trial";
import { createHash } from "node:crypto";

export type AuthResult =
  { ok: true; next: "painel" | "boas-vindas" | "confirmar-email" } | { ok: false; error: string };

const signUpSchema = z.object({
  name: z.string().trim().min(1).max(60),
  company: z.string().trim().min(1).max(120),
  email: z.email(),
  password: newPassword,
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
  over_email_send_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  email_address_not_authorized: "O cadastro por e-mail ainda não está liberado. Fale pelo WhatsApp.",
  email_address_invalid: "Este e-mail não é aceito. Use outro.",
  signup_disabled: "Novos cadastros estão desligados no momento.",
  same_password: "A nova senha precisa ser diferente da anterior.",
};

function errorMessage(error: { code?: string }) {
  if (error.code === "weak_password") return weakPasswordMessage(error);
  return ERRORS[error.code ?? ""] ?? GENERIC;
}

function fail(error: { code?: string }): AuthResult {
  return { ok: false, error: errorMessage(error) };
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
  await restoreAdminView(data.user?.email);
  await rememberCompany(supabase);
  return { ok: true, next: "boas-vindas" };
}

export async function signIn(input: z.input<typeof signInSchema>): Promise<AuthResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };

  const { email, password, remember } = parsed.data;
  const supabase = await createClient({ shortSession: !remember });
  if (!supabase) return { ok: false, error: UNAVAILABLE };

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(error);

  const cookieStore = await cookies();
  if (remember) cookieStore.delete(SHORT_SESSION_COOKIE);
  else cookieStore.set(SHORT_SESSION_COOKIE, "1", { path: "/", sameSite: "lax", httpOnly: true });
  cookieStore.delete(PRESENTATION_COOKIE);
  await clearAdminView();
  await restoreAdminView(data.user.email);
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

export type PasswordResult = { ok: true } | { ok: false; error: string; expired?: true };

const resetSchema = z.object({ email: z.email() });

const newPasswordSchema = z.object({
  password: newPassword,
  // O link do e-mail traz um "token" (modelo em português) ou um "code" (modelo padrão do Supabase).
  link: z.object({ kind: z.enum(["token", "code"]), value: z.string().min(1).max(512) }),
});

/** Guarda por 10 minutos qual link este navegador já abriu, para tentar outra senha sem pedir outro e-mail. */
const RECOVERY_COOKIE = "sigra-recuperacao";

const EXPIRED_LINK = "Este link venceu ou já foi usado. Peça outro.";
const OTHER_BROWSER = "Abra o link no mesmo aparelho e navegador em que você fez o pedido, ou peça outro.";
const NO_EMAIL = "Ainda não conseguimos enviar e-mail para este endereço. Fale pelo WhatsApp para recuperar o acesso.";

function recoveryMark(userId: string, link: string) {
  return createHash("sha256").update(`${userId}:${link}`).digest("base64url");
}

export async function requestPasswordReset(input: z.input<typeof resetSchema>): Promise<PasswordResult> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };

  const supabase = await createClient({ shortSession: false });
  if (!supabase) return { ok: false, error: UNAVAILABLE };

  // Para um e-mail sem conta o Supabase responde sem erro e não envia nada: a tela não conta quem tem cadastro.
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: new URL(NEW_PASSWORD_PATH, APP_CONFIG.url).href,
  });
  if (!error) return { ok: true };
  if (error.code === "email_address_not_authorized") return { ok: false, error: NO_EMAIL };
  return { ok: false, error: ERRORS[error.code ?? ""] ?? GENERIC };
}

export async function setNewPassword(input: z.input<typeof newPasswordSchema>): Promise<PasswordResult> {
  const parsed = newPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };

  const supabase = await createClient({ shortSession: true });
  if (!supabase) return { ok: false, error: UNAVAILABLE };

  const { password, link } = parsed.data;
  const cookieStore = await cookies();
  const { data: current } = await supabase.auth.getClaims();
  const mark = cookieStore.get(RECOVERY_COOKIE)?.value;
  const opened = Boolean(current?.claims) && mark === recoveryMark(current?.claims.sub ?? "", link.value);

  // O link vale uma vez só. Ele é gasto no envio da senha, não ao abrir a tela: assim o antivírus do e-mail,
  // que abre os links, não o gasta antes da pessoa. Sem link aceito, a senha de quem já está conectado não muda.
  if (!opened) {
    const { data, error } =
      link.kind === "token"
        ? await supabase.auth.verifyOtp({ type: "recovery", token_hash: link.value })
        : await supabase.auth.exchangeCodeForSession(link.value);
    if (error || !data.user) {
      if (error?.code === "pkce_code_verifier_not_found") return { ok: false, expired: true, error: OTHER_BROWSER };
      // Sem resposta, servidor fora ou muitas tentativas: o link pode continuar valendo.
      if (error && (!error.status || error.status === 429 || error.status >= 500)) {
        return { ok: false, error: ERRORS[error.code ?? ""] ?? GENERIC };
      }
      return { ok: false, expired: true, error: EXPIRED_LINK };
    }

    cookieStore.set(RECOVERY_COOKIE, recoveryMark(data.user.id, link.value), {
      path: "/",
      maxAge: 600,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
    cookieStore.set(SHORT_SESSION_COOKIE, "1", { path: "/", sameSite: "lax", httpOnly: true });
    cookieStore.delete(PRESENTATION_COOKIE);
    await clearAdminView();
    await rememberCompany(supabase);
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, error: errorMessage(error) };

  // Senha trocada: a conta sai de todos os aparelhos e a pessoa entra de novo com a senha nova.
  await supabase.auth.signOut({ scope: "global" });
  cookieStore.delete(RECOVERY_COOKIE);
  cookieStore.delete(SHORT_SESSION_COOKIE);
  await clearCompanyCookies();
  return { ok: true };
}
