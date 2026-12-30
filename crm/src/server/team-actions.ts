"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { z } from "zod";

import { APP_CONFIG } from "@/config/app-config";
import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { newPassword, weakPasswordMessage } from "@/lib/password";
import { PRESENTATION_COOKIE } from "@/lib/presentation";
import { TEAM_PATH } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { SHORT_SESSION_COOKIE } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { INVITE_PATH } from "@/lib/team";

import { getPlan } from "./billing/plan";
import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { mirrorCompany } from "./client-project/mirror";
import { clearAdminView, clearCompanyCookies, restoreAdminView, setCompanyCookies } from "./company-cookies";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { isSettingsLocked, SETTINGS_LOCKED, unlockSettings } from "./settings-lock";
import { inviteHash, listInvites, listTeam } from "./team";
import { randomBytes } from "node:crypto";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const FAILED = "Não consegui concluir. Tente de novo.";
const ONLY_OWNER = "Só o dono da conta mexe na equipe.";
const INVITE_GONE =
  "Não consegui criar o acesso. O convite pode ter vencido ou já ter sido usado, ou a equipe da empresa está cheia.";

export type InviteResult = { ok: true; link: string } | { ok: false; error: string };

const nameSchema = z.string().trim().min(1).max(60);

/** Cria um link de convite que serve uma vez. Ele só aparece agora: no banco fica o resumo. */
export async function createInvite(name: string): Promise<InviteResult> {
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: "Digite o nome de quem vai entrar." };
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (session.account.role !== "owner") return { ok: false, error: ONLY_OWNER };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };
  const plan = await getPlan();
  if (plan?.seats) {
    const [members, invites] = await Promise.all([listTeam(), listInvites()]);
    if (members.length + invites.length >= plan.seats) {
      const error =
        plan.seats === 1
          ? `O plano ${plan.name} é para 1 pessoa. Para chamar a equipe, mude de plano pelo WhatsApp.`
          : `O plano ${plan.name} tem até ${plan.seats} pessoas, contando convites abertos. Para mudar, fale pelo WhatsApp.`;
      return { ok: false, error };
    }
  }

  const token = randomBytes(32).toString("base64url");
  const { error } = await session.supabase
    .from("invites")
    .insert({ company_id: session.account.companyId, token_hash: inviteHash(token), name: parsed.data });
  if (error) return { ok: false, error: FAILED };

  revalidatePath(TEAM_PATH);
  return { ok: true, link: new URL(`${INVITE_PATH}/${token}`, APP_CONFIG.url).href };
}

export async function cancelInvite(inviteId: string): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (session.account.role !== "owner" || !z.uuid().safeParse(inviteId).success) {
    return { ok: false, error: ONLY_OWNER };
  }
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };
  const { error } = await session.supabase.from("invites").delete().eq("id", inviteId);
  if (error) return { ok: false, error: FAILED };
  revalidatePath(TEAM_PATH);
  return { ok: true };
}

/** Tira o acesso de alguém da equipe. As pessoas de quem ele cuidava passam para o dono. */
export async function removeMember(userId: string): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (session.account.role !== "owner") return { ok: false, error: ONLY_OWNER };
  if (!z.uuid().safeParse(userId).success) return { ok: false, error: FAILED };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Remover ainda não está liberado neste SIGRA. Fale pelo WhatsApp." };

  // Lido com o login do dono: o banco só devolve quem é da mesma empresa.
  const target = await session.supabase.from("company_members").select("role").eq("user_id", userId).maybeSingle();
  if (target.error || target.data?.role !== "member") return { ok: false, error: FAILED };

  const moved = await session.db
    .from("clients")
    .update({ responsible_id: session.account.userId })
    .eq("responsible_id", userId);
  if (moved.error) return { ok: false, error: FAILED };

  // A conta foi criada pelo convite e só existe nesta empresa: apagar encerra o acesso na hora.
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { ok: false, error: FAILED };
  await mirrorCompany(session.account.companyId);

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

const acceptSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  name: nameSchema,
  email: z.email(),
  password: newPassword,
});

export type AcceptResult = { ok: true; next: "painel" | "confirmar-email" } | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  user_already_exists: "Já existe uma conta com este e-mail. Use outro e-mail neste convite.",
  email_exists: "Já existe uma conta com este e-mail. Use outro e-mail neste convite.",
  over_email_send_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  email_address_not_authorized: "O cadastro por e-mail ainda não está liberado. Fale pelo WhatsApp.",
  email_address_invalid: "Este e-mail não é aceito. Use outro.",
  signup_disabled: "Novos cadastros estão desligados no momento.",
};

/** O banco recusa o cadastro quando o convite não vale mais. O erro chega como falha 500, sem código. */
const REFUSED_BY_DATABASE = "Database error saving new user";

/** Cria o acesso de quem foi convidado, já dentro da empresa. */
export async function acceptInvite(input: z.input<typeof acceptSchema>): Promise<AcceptResult> {
  const parsed = acceptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira os campos e tente de novo." };

  const supabase = await createClient({ shortSession: false });
  if (!supabase) return { ok: false, error: "O acesso às contas está fora do ar. Fale pelo WhatsApp." };

  const { token, name, email, password } = parsed.data;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name, invite: token }, emailRedirectTo: new URL("/auth/confirm", APP_CONFIG.url).href },
  });
  if (error) {
    if (error.message.includes(REFUSED_BY_DATABASE)) return { ok: false, error: INVITE_GONE };
    if (error.code === "weak_password") return { ok: false, error: weakPasswordMessage(error) };
    return { ok: false, error: ERRORS[error.code ?? ""] ?? "Não deu certo agora. Tente de novo." };
  }
  if (!data.session) return { ok: true, next: "confirmar-email" };

  const cookieStore = await cookies();
  cookieStore.delete(SHORT_SESSION_COOKIE);
  cookieStore.delete(PRESENTATION_COOKIE);
  await clearAdminView();
  await restoreAdminView(data.user?.email);
  const company = await supabase.from("companies").select("id, segment, team_size").maybeSingle();
  if (company.data) {
    await mirrorCompany(company.data.id);
    await setCompanyCookies(company.data.segment, company.data.team_size);
  }
  return { ok: true, next: "painel" };
}

/** Sai da conta que está aberta neste aparelho e volta para o convite. */
export async function leaveForInvite(token: string) {
  const supabase = await createClient();
  await supabase?.auth.signOut({ scope: "local" });
  const cookieStore = await cookies();
  cookieStore.delete(SHORT_SESSION_COOKIE);
  cookieStore.delete(PRESENTATION_COOKIE);
  await clearAdminView();
  await clearCompanyCookies();
  redirect(`${INVITE_PATH}/${encodeURIComponent(token)}`);
}
