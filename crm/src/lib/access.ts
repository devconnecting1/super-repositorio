// Quem vê o quê: o cliente vê os módulos do ramo dele; o administrador vê todos.
// Vale no menu, na busca e no servidor (src/proxy.ts).
import { MODULES } from "@/data/modules";
import { findSegment, type Segment, type SegmentId, teamModules } from "@/data/segments";
import { BILLING_PATH } from "@/lib/billing";

export const SEGMENT_COOKIE = "sigra-ramo";
export const TEAM_COOKIE = "sigra-equipe";
/** Só diz à tela que mostre a visão completa. Quem libera o acesso é o cookie assinado. */
export const ADMIN_VIEW_COOKIE = "sigra-visao";

/** O que todo ramo tem além dos módulos principais e do funil. */
const COMMON = ["Notas fiscais", "Agenda", "Tarefas", "Chat", "Finanças"];

export function clientMenu(segment: Segment, teamSize: string | null) {
  const used = new Set(segment.menu.map((name) => MODULES[name]?.url));
  const wanted = [segment.funnel ?? "Funil de vendas", ...COMMON, ...segment.extras, ...teamModules(teamSize)];

  // Dois nomes podem abrir a mesma tela ("Vendas" e "Funil de vendas"): fica o primeiro.
  const extras = wanted.filter((name) => {
    const url = MODULES[name]?.url;
    if (!url || used.has(url)) return false;
    used.add(url);
    return true;
  });

  return { core: segment.menu, extras };
}

export function isClientPath(pathname: string, segmentId: string | undefined, teamSize: string | undefined) {
  const menu = clientMenu(findSegment((segmentId ?? null) as SegmentId | null), teamSize ?? null);
  const urls = [...menu.core, ...menu.extras].map((name) => MODULES[name]?.url);
  urls.push("/dashboard/profile", BILLING_PATH);

  // /mail e /chat são as mesmas telas, abertas fora do painel.
  const path = pathname.replace(/^\/(mail|chat)(?=\/|$)/, "/dashboard/$1");

  return urls.some((url) => url !== undefined && (path === url || path.startsWith(`${url}/`)));
}
