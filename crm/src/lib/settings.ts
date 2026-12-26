// Telas de Configurações. Nelas o menu lateral troca os módulos do segmento por estas seções.
import { BILLING_PATH } from "@/lib/billing";
import { INTEGRATIONS_PATH } from "@/lib/google";

/** Assistentes de IA (MCP). Fica aqui para lib/access não depender de lib/ai, que depende dele. */
export const AI_PATH = "/dashboard/ia";

export const PROFILE_PATH = "/dashboard/profile";
export const COMPANY_PATH = "/dashboard/empresa";
export const TEAM_PATH = "/dashboard/equipe";
export const MODULES_PATH = "/dashboard/modulos";
export const MESSAGES_PATH = "/dashboard/mensagens";
export const PIPELINE_PATH = "/dashboard/etapas";
export const RECEIVING_PATH = "/dashboard/recebimento";
export const SECURITY_PATH = "/dashboard/seguranca";
export const APPEARANCE_PATH = "/dashboard/aparencia";
export const USAGE_PATH = "/dashboard/uso";

export const SETTINGS_PATHS: readonly string[] = [
  PROFILE_PATH,
  SECURITY_PATH,
  APPEARANCE_PATH,
  COMPANY_PATH,
  MODULES_PATH,
  MESSAGES_PATH,
  PIPELINE_PATH,
  RECEIVING_PATH,
  TEAM_PATH,
  BILLING_PATH,
  INTEGRATIONS_PATH,
  AI_PATH,
  USAGE_PATH,
];

export function isSettingsPath(pathname: string) {
  return SETTINGS_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
