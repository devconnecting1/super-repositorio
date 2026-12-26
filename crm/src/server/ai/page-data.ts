// O que a tela de Configurações > Assistentes de IA mostra.
import { AI_MODULE_KEYS, type AiModuleKey, type AiPermissions, companyModules } from "@/lib/ai";
import { memberName } from "@/lib/team";

import { getSession } from "../session";

export interface AiConnectionView {
  id: string;
  app: string;
  host: string;
  person: string;
  own: boolean;
  since: string;
  lastUsed: string | null;
}

export interface AiLogView {
  id: number;
  when: string;
  person: string;
  app: string;
  module: string;
  op: "criar" | "alterar" | "excluir";
  item: string;
}

export interface AiPageData {
  /** Falso quando o banco ainda não tem as tabelas, ou sem conta (apresentação). */
  available: boolean;
  enabled: boolean;
  permissions: AiPermissions;
  connections: AiConnectionView[];
  log: AiLogView[];
}

const EMPTY: AiPageData = { available: false, enabled: false, permissions: {}, connections: [], log: [] };

export async function getAiPageData(): Promise<AiPageData> {
  const session = await getSession();
  if (!session) return EMPTY;
  const { supabase, account } = session;

  const [settings, connections, log, members] = await Promise.all([
    supabase.from("ai_settings").select("enabled, permissions").eq("company_id", account.companyId).maybeSingle(),
    supabase.from("ai_connections").select("*").order("created_at", { ascending: false }),
    session.db.from("ai_log").select("*").order("id", { ascending: false }).limit(50),
    supabase.from("company_members").select("user_id, name, email"),
  ]);
  if (settings.error) {
    console.error("ia: não consegui ler a configuração", settings.error.message);
    return EMPTY;
  }

  const people = new Map((members.data ?? []).map((row) => [row.user_id, memberName(row.name, row.email)]));
  const apps = new Map((connections.data ?? []).map((row) => [row.id, row.client_name]));
  const labels = new Map(
    companyModules(account.segment, account.teamSize, account.hiddenModules).map(({ key, label }) => [key, label]),
  );
  const moduleName = (key: string) =>
    AI_MODULE_KEYS.includes(key as AiModuleKey) ? (labels.get(key as AiModuleKey) ?? key) : key;

  return {
    available: true,
    enabled: settings.data?.enabled ?? false,
    permissions: settings.data?.permissions ?? {},
    connections: (connections.data ?? [])
      .filter((row) => !row.revoked_at)
      .map((row) => ({
        id: row.id,
        app: row.client_name || "App sem nome",
        host: row.redirect_host,
        person: people.get(row.user_id) ?? "Alguém da equipe",
        own: row.user_id === account.userId,
        since: row.created_at,
        lastUsed: row.last_used_at,
      })),
    log: (log.data ?? []).map((row) => ({
      id: row.id,
      when: row.created_at,
      person: people.get(row.user_id) ?? "Alguém que saiu",
      app: (row.connection_id && apps.get(row.connection_id)) || "App de IA",
      module: moduleName(row.module),
      op: row.op,
      item: row.item,
    })),
  };
}
