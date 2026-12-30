// Quem abre o painel do desenvolvedor e como os números são lidos. Três coisas precisam valer juntas, todas
// conferidas aqui no servidor: a empresa de quem entrou é do segmento do desenvolvedor (só o servidor grava isso
// no banco), a pessoa é a dona e o navegador tem o cookie assinado de administrador.
import { cache } from "react";

import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { DEVELOPER_SEGMENT } from "@/data/segments";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { DEFAULT_SERVER_LIMITS, type DevPanels, type ServerLimits } from "@/lib/developer";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { sigraPix } from "./billing/config";
import { getSession } from "./session";

/** null: não é a conta do desenvolvedor. "falta-codigo": é ela, mas o código não foi digitado neste navegador. */
export const getDeveloperAccess = cache(async (): Promise<"liberado" | "falta-codigo" | null> => {
  const session = await getSession();
  if (session?.account.role !== "owner" || session.account.segment !== DEVELOPER_SEGMENT) return null;
  const cookieStore = await cookies();
  return isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value) ? "liberado" : "falta-codigo";
});

export type Panel<T> = { state: "ok"; data: T } | { state: "falta-codigo" | "sem-chave" | "sem-banco" | "erro" };

/** Os números de uma tela do painel. Para qualquer outra conta, a tela não existe. */
export async function readPanel<Name extends keyof DevPanels>(name: Name): Promise<Panel<DevPanels[Name]>> {
  const access = await getDeveloperAccess();
  if (access === null) notFound();
  if (access === "falta-codigo") return { state: "falta-codigo" };

  const admin = createAdminClient();
  if (!admin) return { state: "sem-chave" };
  const { data, error } = await admin.rpc(name);
  if (error) {
    // A função ainda não existe: a migração não chegou a este banco.
    if (error.code === "PGRST202") return { state: "sem-banco" };
    reportWarning(`painel do desenvolvedor: não consegui ler ${name}`, error);
    return { state: "erro" };
  }
  return { state: "ok", data: data as unknown as DevPanels[Name] };
}

/** Os números da Visão geral, lidos uma vez por pedido. */
export const readOverview = cache(() => readPanel("dev_overview"));

/** O que o servidor aguenta, como está no banco. Só as telas do painel chamam, depois de conferir o acesso. */
export async function readServerLimits(): Promise<ServerLimits> {
  const admin = createAdminClient();
  if (!admin) return DEFAULT_SERVER_LIMITS;
  const { data, error } = await admin
    .from("server_limits")
    .select("name, database_mb, storage_gb, egress_gb")
    .maybeSingle();
  // PGRST205 e 42P01: a tabela ainda não existe neste banco.
  if (error && error.code !== "PGRST205" && error.code !== "42P01") {
    reportWarning("painel do desenvolvedor: não consegui ler os limites do servidor", error);
  }
  return data ?? DEFAULT_SERVER_LIMITS;
}

/** Só diz se cada chave existe. O valor nunca sai daqui. */
const SETTINGS: { name: string; use: string }[] = [
  { name: "SUPABASE_SECRET_KEY", use: "Ler o banco no servidor" },
  { name: "SIGRA_ADMIN_CODE", use: "Entrar como administrador" },
  { name: "SIGRA_COFRE_KEY", use: "Guardar as chaves dos clientes cifradas" },
  { name: "GOOGLE_CLIENT_ID", use: "Google Agenda e Gmail" },
  { name: "GOOGLE_CLIENT_SECRET", use: "Google Agenda e Gmail" },
  { name: "SIGRA_ERROS_TOKEN", use: "Mandar os erros para os Issues" },
];

export async function serverSettings() {
  const pix = {
    name: "Chave PIX, em Recebimento",
    use: "Receber a mensalidade",
    ready: (await sigraPix()) !== null,
  };
  return [...SETTINGS.map((setting) => ({ ...setting, ready: Boolean(process.env[setting.name]?.trim()) })), pix];
}
