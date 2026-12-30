"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { AI_OPS, type AiPermissions, CONSENT_PATH, cleanPermissions, companyModules, knownApp } from "@/lib/ai";
import { AI_PATH } from "@/lib/settings";

import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { unlockSettings } from "./settings-lock";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const INVALID = "Confira os campos e tente de novo.";
const FAILED = "Não consegui salvar. Tente de novo.";
const ONLY_OWNER = "Só o dono da conta muda o que a IA pode fazer.";

const settingsSchema = z.object({
  enabled: z.boolean(),
  permissions: z.record(z.string().max(40), z.partialRecord(z.enum(AI_OPS), z.boolean())),
});

/** Liga ou desliga a IA na empresa e escolhe o que ela faz em cada módulo. Só o dono; o banco também confere. */
export async function saveAiSettings(input: { enabled: boolean; permissions: AiPermissions }): Promise<SaveResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  const { account, supabase } = session;
  if (account.role !== "owner") return { ok: false, error: ONLY_OWNER };
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };

  // Vale só o que a empresa tem: o resto fica desligado.
  const mine = new Set<string>(
    companyModules(account.segment, account.teamSize, account.hiddenModules).map(({ key }) => key),
  );
  const chosen = Object.fromEntries(Object.entries(parsed.data.permissions).filter(([key]) => mine.has(key)));

  const { error } = await supabase.from("ai_settings").upsert({
    company_id: account.companyId,
    enabled: parsed.data.enabled,
    permissions: cleanPermissions(chosen),
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("ia: não consegui salvar", error.message);
    return { ok: false, error: FAILED };
  }
  await mirrorCompany(account.companyId);
  revalidatePath(AI_PATH);
  return { ok: true };
}

/** Desliga um app. O banco corta o acesso na hora; a própria pessoa também perde a autorização no login. */
export async function disconnectAi(connectionId: string): Promise<SaveResult> {
  if (!z.uuid().safeParse(connectionId).success) return { ok: false, error: INVALID };
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  const { account, supabase } = session;
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };

  const revoked = await supabase
    .from("ai_connections")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", connectionId)
    .select("user_id, client_id")
    .maybeSingle();
  if (revoked.error || !revoked.data) return { ok: false, error: "Não consegui desconectar. Tente de novo." };

  if (revoked.data.user_id === account.userId) {
    const { error } = await supabase.auth.oauth.revokeGrant({ clientId: revoked.data.client_id });
    // Sem a autorização antiga para apagar, não há o que avisar: o banco já cortou o acesso.
    if (error) console.error("ia: autorização já não existia", error.message);
  }
  await mirrorCompany(account.companyId);
  revalidatePath(AI_PATH);
  return { ok: true };
}

const authorization = z.string().regex(/^[\w-]{10,100}$/);

function backToConsent(id: string, error: string): never {
  redirect(`${CONSENT_PATH}?authorization_id=${encodeURIComponent(id)}&erro=${error}`);
}

/** O botão da tela de autorização. Tudo é lido de novo no servidor: nada vem do formulário além do pedido. */
export async function decideConsent(authorizationId: string, approve: boolean): Promise<void> {
  if (!authorization.safeParse(authorizationId).success) redirect(CONSENT_PATH);
  const session = await getSession();
  if (!session) backToConsent(authorizationId, "sessao");
  const { account, supabase } = session;
  const { oauth } = supabase.auth;

  const details = await oauth.getAuthorizationDetails(authorizationId);
  if (details.error || !details.data) backToConsent(authorizationId, "expirou");
  // Já autorizado antes: só volta para o app.
  if (!("authorization_id" in details.data)) redirect(details.data.redirect_url);

  if (!approve) {
    const denied = await oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
    if (denied.error || !denied.data) backToConsent(authorizationId, "expirou");
    redirect(denied.data.redirect_url);
  }

  const app = knownApp(details.data.redirect_uri);
  if (!app) backToConsent(authorizationId, "desconhecido");
  // Na conta do desenvolvedor, dar acesso a um app também pede o código.
  if (await unlockSettings()) backToConsent(authorizationId, "codigo");

  const settings = await supabase.from("ai_settings").select("enabled").eq("company_id", account.companyId);
  if (!settings.data?.[0]?.enabled) backToConsent(authorizationId, "desligada");

  // A conexão é registrada antes de o app receber o acesso: sem ela, o token não abre nada.
  const connection = {
    company_id: account.companyId,
    user_id: account.userId,
    client_id: details.data.client.id,
    client_name: details.data.client.name.slice(0, 120),
    redirect_host: app.host.slice(0, 200),
  };
  const fresh = { created_at: new Date().toISOString(), revoked_at: null };
  const added = await supabase.from("ai_connections").insert(connection);
  if (added.error) {
    // O mesmo app autorizado de novo: a ligação antiga volta a valer.
    const again = await supabase
      .from("ai_connections")
      .update({ client_name: connection.client_name, redirect_host: connection.redirect_host, ...fresh })
      .eq("user_id", account.userId)
      .eq("client_id", connection.client_id)
      .select("id");
    if (!again.data?.length) {
      console.error("ia: não consegui registrar a conexão", added.error.message);
      backToConsent(authorizationId, "erro");
    }
  }

  // Empresa com projeto próprio: a conexão nova precisa chegar lá, senão a IA não enxerga nada.
  await mirrorCompany(account.companyId);

  const approved = await oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true });
  if (approved.error || !approved.data) backToConsent(authorizationId, "expirou");
  redirect(approved.data.redirect_url);
}
