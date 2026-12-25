// Quem vê o quê: o cliente vê, do segmento dele, só o que funciona; o administrador vê tudo.
// Vale no menu, na busca e no servidor (src/proxy.ts).
import { MODULES } from "@/data/modules";
import { findSegment, type Segment, type SegmentId, teamModules } from "@/data/segments";
import { READY_SCREENS } from "@/lib/screens";
import { SETTINGS_PATHS } from "@/lib/settings";

export const SEGMENT_COOKIE = "sigra-ramo";
export const TEAM_COOKIE = "sigra-equipe";
/** Só diz à tela que mostre a visão completa. Quem libera o acesso é o cookie assinado. */
export const ADMIN_VIEW_COOKIE = "sigra-visao";

/** O que todo segmento tem além dos módulos principais e do funil. */
const COMMON = ["Notas fiscais", "Agenda", "Tarefas", "Chat", "Finanças"];

/** Telas que só têm o que mostrar quando o segmento tem pelo menos uma destas outras. */
const NEEDS: Record<string, string[]> = {
  // A nota é emitida a partir de uma cobrança.
  "/dashboard/notas": ["/dashboard/cobrancas"],
  // Finanças soma os valores destes cadastros.
  "/dashboard/finance": ["contratos", "matriculas", "cobrancas", "pedidos", "orcamentos", "ordens", "chamados"].map(
    (screen) => `/dashboard/${screen}`,
  ),
};

/** Tudo o que o segmento tem, com as telas que ainda são só exemplo. */
export function segmentMenu(segment: Segment, teamSize: string | null) {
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

/** Ficam sempre no menu: o Início e o cadastro de pessoas. */
export const ALWAYS_ON: ReadonlySet<string> = new Set(["/dashboard/default", "/dashboard/clientes"]);

/**
 * O menu do cliente: sai o que é só exemplo, o que, no segmento dele, nunca teria o que mostrar
 * e o que o dono desligou em Configurações (hidden).
 */
export function clientMenu(segment: Segment, teamSize: string | null, hidden: readonly string[] = []) {
  const { core, extras } = segmentMenu(segment, teamSize);
  const urls = new Set([...core, ...extras].map((name) => MODULES[name]?.url));

  const works = (name: string) => {
    const url = MODULES[name]?.url;
    if (!url || !READY_SCREENS.has(url)) return false;
    if (hidden.includes(url) && !ALWAYS_ON.has(url)) return false;
    return NEEDS[url]?.some((needed) => urls.has(needed)) ?? true;
  };

  return { core: core.filter(works), extras: extras.filter(works) };
}

/** Os endereços das telas que estão no menu do cliente. */
export function clientUrls(segment: Segment, teamSize: string | null, hidden: readonly string[] = []) {
  const { core, extras } = clientMenu(segment, teamSize, hidden);
  return new Set([...core, ...extras].flatMap((name) => MODULES[name]?.url ?? []));
}

export function isClientPath(pathname: string, segmentId: string | undefined, teamSize: string | undefined) {
  const segment = findSegment((segmentId ?? null) as SegmentId | null);
  // Configurações valem para qualquer segmento.
  const urls = [...clientUrls(segment, teamSize ?? null), ...SETTINGS_PATHS];

  // /chat é a mesma tela aberta fora do painel. /mail ficou só como demonstração: o cliente usa /dashboard/mail.
  const path = pathname.replace(/^\/chat(?=\/|$)/, "/dashboard/chat");
  // O endereço sem tela só leva ao Início.
  if (path === "/dashboard") return true;

  return urls.some((url) => path === url || path.startsWith(`${url}/`));
}
