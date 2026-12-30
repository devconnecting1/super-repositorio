// Na conta do desenvolvedor, as Configurações pedem o código de administrador, como o painel do desenvolvedor.
// As telas conferem antes de ler e as gravações antes de gravar. O banco também recusa (migração
// codigo_nas_configuracoes), a não ser pelo login que o servidor liberou por um minuto.
import { cookies } from "next/headers";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { getDeveloperAccess } from "./developer";
import { getSession } from "./session";

export const SETTINGS_LOCKED = "Digite o código do administrador para mudar as Configurações desta conta.";
const UNLOCK_FAILED = "Não consegui confirmar o código. Tente de novo.";

/** Verdadeiro só na conta do desenvolvedor, enquanto o código não foi digitado neste navegador. */
export async function isSettingsLocked() {
  return (await getDeveloperAccess()) === "falta-codigo";
}

/**
 * Antes de uma gravação das Configurações feita com o login da pessoa. Devolve o motivo quando não pode. Com o
 * código digitado, libera no banco este login; para as contas de clientes não faz nada.
 */
export async function unlockSettings(): Promise<string | null> {
  if (await isSettingsLocked()) return SETTINGS_LOCKED;
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return null;

  const session = await getSession();
  const admin = createAdminClient();
  if (!session || !admin) return null;
  const { data } = await session.supabase.auth.getClaims();
  const login = data?.claims.session_id;
  if (!login) return null;

  const { error } = await admin.rpc("unlock_developer_settings", { target_session: login });
  // PGRST202: a migração ainda não chegou a este banco, então ele também não recusa nada.
  if (!error || error.code === "PGRST202") return null;
  reportWarning("configurações: não consegui liberar o login", error);
  return UNLOCK_FAILED;
}
