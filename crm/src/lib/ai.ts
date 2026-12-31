// Assistentes de IA (MCP): os módulos que um app de IA pode usar e o que cada permissão quer dizer neles.
// Serve à tela de Configurações, à tela de autorização e ao servidor MCP. O banco cobra as mesmas regras
// (supabase/migrations/*_assistente_ia.sql): módulo novo aqui precisa de regra lá.
import { MODULES } from "@/data/modules";
import { findSegment, type SegmentId } from "@/data/segments";
import { clientMenu } from "@/lib/access";

/** O endereço que a pessoa cola no app de IA. */
export const MCP_PATH = "/api/mcp";
/** A tela em que a pessoa autoriza o app. O mesmo caminho precisa estar no painel do Supabase (OAuth Server). */
export const CONSENT_PATH = "/oauth/consent";

export const AI_OPS = ["ver", "criar", "alterar", "excluir"] as const;
export type AiOp = (typeof AI_OPS)[number];

export const AI_OP_NAMES: Record<AiOp, string> = {
  ver: "Ver",
  criar: "Criar",
  alterar: "Alterar",
  excluir: "Excluir",
};

/** O que fica gravado em ai_settings.permissions. O que falta vale como desligado. */
export type AiPermissions = Partial<Record<string, Partial<Record<AiOp, boolean>>>>;

/** A resposta de public.ai_status(), para o app conectado. */
export interface AiStatus {
  company_id: string;
  company: string;
  segment: string;
  team_size: string | null;
  hidden_modules: string[];
  /** As etapas e origens que o dono escreveu; null vale as do segmento. */
  stages?: unknown;
  origins?: unknown;
  /** As mensagens de WhatsApp do dono, quando a IA vê os clientes. */
  ready_messages?: unknown;
  role: string;
  name: string;
  email: string;
  enabled: boolean;
  permissions: AiPermissions;
  overdue_days: number;
}

export const AI_MODULE_KEYS = [
  "clientes",
  "imoveis",
  "visitas",
  "atendimentos",
  "contratos",
  "matriculas",
  "turmas",
  "processos",
  "prazos",
  "pedidos",
  "orcamentos",
  "ordens",
  "chamados",
  "cardapio",
  "servicos",
  "planos",
  "cobrancas",
  "tarefas",
] as const;
export type AiModuleKey = (typeof AI_MODULE_KEYS)[number];

interface AiModuleInfo {
  /** A tela do painel que o módulo acompanha: a IA só tem o que o segmento tem. */
  url: string;
  /** Só o que a própria tela faz. */
  ops: readonly AiOp[];
  /** O que "Alterar" quer dizer neste módulo. */
  change: string;
}

const ALL = AI_OPS;
const NO_DELETE = ["ver", "criar", "alterar"] as const;
const screen = (name: string) => `/dashboard/${name}`;

export const AI_MODULES: Record<AiModuleKey, AiModuleInfo> = {
  clientes: {
    url: screen("clientes"),
    ops: ALL,
    change: "editar o cadastro, registrar contato e marcar quem não fechou",
  },
  imoveis: { url: screen("imoveis"), ops: ALL, change: "editar o cadastro e a situação" },
  visitas: { url: screen("visitas"), ops: ALL, change: "remarcar" },
  atendimentos: { url: screen("atendimentos"), ops: ALL, change: "remarcar" },
  contratos: { url: screen("contratos"), ops: ALL, change: "editar o cadastro e a situação" },
  matriculas: { url: screen("matriculas"), ops: ALL, change: "editar o cadastro e a situação" },
  turmas: { url: screen("turmas"), ops: ALL, change: "editar o cadastro e a situação" },
  processos: { url: screen("processos"), ops: ALL, change: "editar o processo e anotar andamentos" },
  prazos: { url: screen("prazos"), ops: ALL, change: "editar o prazo e a situação" },
  pedidos: { url: screen("pedidos"), ops: NO_DELETE, change: "mudar a etapa" },
  orcamentos: { url: screen("orcamentos"), ops: NO_DELETE, change: "mudar a etapa" },
  ordens: { url: screen("ordens"), ops: NO_DELETE, change: "mudar a etapa" },
  chamados: { url: screen("chamados"), ops: NO_DELETE, change: "mudar a etapa" },
  cardapio: { url: screen("cardapio"), ops: NO_DELETE, change: "editar preço e disponibilidade" },
  servicos: { url: screen("servicos"), ops: NO_DELETE, change: "editar preço e pausar" },
  planos: { url: screen("planos"), ops: NO_DELETE, change: "editar preço e pausar" },
  cobrancas: { url: screen("cobrancas"), ops: NO_DELETE, change: "dar baixa como paga" },
  tarefas: { url: screen("tasks"), ops: ALL, change: "marcar como feita ou reabrir" },
};

export interface CompanyModule extends AiModuleInfo {
  key: AiModuleKey;
  /** O nome que o segmento dá: "Alunos", "Pacientes", "Honorários"... */
  label: string;
}

/** Os módulos que a empresa tem, na ordem do menu dela. O que o dono desligou em Módulos (hidden) fica de fora. */
export function companyModules(
  segmentId: string,
  teamSize: string | null,
  hidden: readonly string[] = [],
): CompanyModule[] {
  const segment = findSegment(segmentId as SegmentId);
  // A conta do desenvolvedor não tem menu de cliente (só o painel dele). A IA dela alcança todos os módulos, para
  // ele usar e testar o SIGRA inteiro: sem isto a tabela de permissões ficava vazia e nada podia ser liberado.
  if (segment.internal) {
    return AI_MODULE_KEYS.map((key) => {
      const label = Object.keys(MODULES).find((name) => MODULES[name].url === AI_MODULES[key].url) ?? key;
      return { key, label, ...AI_MODULES[key] };
    });
  }
  const menu = clientMenu(segment, teamSize, hidden);
  return [...menu.core, ...menu.extras].flatMap((name) => {
    const url = MODULES[name]?.url;
    const key = AI_MODULE_KEYS.find((id) => AI_MODULES[id].url === url);
    return key ? [{ key, label: name, ...AI_MODULES[key] }] : [];
  });
}

/** Deixa só módulos e operações que existem. Quem cria, altera ou exclui precisa ver. */
export function cleanPermissions(input: AiPermissions): AiPermissions {
  return Object.fromEntries(
    AI_MODULE_KEYS.map((key) => {
      const { ops } = AI_MODULES[key];
      const chosen = input[key] ?? {};
      const writes = ops.some((op) => op !== "ver" && chosen[op] === true);
      const allowed = (op: AiOp) => ops.includes(op) && (chosen[op] === true || (op === "ver" && writes));
      return [key, Object.fromEntries(ops.map((op) => [op, allowed(op)]))];
    }),
  );
}

/** As mesmas operações em todos os módulos; o que um módulo não faz fica de fora. */
export function presetPermissions(modules: Pick<CompanyModule, "key">[], ops: readonly AiOp[]): AiPermissions {
  const chosen = Object.fromEntries(ops.map((op) => [op, true]));
  return cleanPermissions(Object.fromEntries(modules.map(({ key }) => [key, chosen])));
}

/** O ponto de partida de quem liga a IA: ver tudo o que a empresa tem, sem mudar nada. */
export function readOnlyPermissions(modules: Pick<CompanyModule, "key">[]): AiPermissions {
  return presetPermissions(modules, ["ver"]);
}

/** Só o que vale mesmo: módulo da empresa, operação existente, IA ligada. */
export function allowedOps(permissions: AiPermissions, module: Pick<CompanyModule, "key" | "ops">): Set<AiOp> {
  const chosen = permissions[module.key];
  if (!chosen?.ver) return new Set();
  return new Set(module.ops.filter((op) => chosen[op] === true));
}

/** Apps cujo endereço de volta o SIGRA reconhece. Outro endereço não é autorizado: é o que evita golpe. */
const APP_HOSTS: Record<string, string> = {
  "claude.ai": "o Claude",
  "claude.com": "o Claude",
  "chatgpt.com": "o ChatGPT",
  "chat.openai.com": "o ChatGPT",
};
/** Programas no próprio computador da pessoa (Claude Code, editores) voltam para um endereço local. */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function knownApp(redirectUri: string): { app: string; host: string } | null {
  let url: URL;
  try {
    url = new URL(redirectUri);
  } catch {
    return null;
  }
  if (url.protocol === "https:" && Object.hasOwn(APP_HOSTS, url.hostname)) {
    return { app: APP_HOSTS[url.hostname], host: url.hostname };
  }
  if (url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname)) {
    return { app: "um programa neste computador", host: url.host };
  }
  return null;
}

/** O endereço que a pessoa (ou o app) usou para chegar ao SIGRA. */
export function siteOrigin(headers: Headers, fallback: string) {
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!host) return fallback;
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  return `${headers.get("x-forwarded-proto") ?? (local ? "http" : "https")}://${host}`;
}
