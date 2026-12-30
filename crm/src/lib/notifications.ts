// As contas do sininho do topo: o que aparece na lista e o número que vai em cima dele.
import type { TodayGroup, TodayItem } from "@/lib/today";

/** Quantos aparecem em cada grupo; o resto fica no Início. */
export const NOTICES_PER_GROUP = 4;

/** "Sem retorno" não vira uma lista no sininho: entra só a contagem, para não esconder o que é urgente. */
export type NoticeGroup = Exclude<TodayGroup, "parado">;

const GROUPS: { id: NoticeGroup; title: string }[] = [
  { id: "atrasado", title: "Atrasado" },
  { id: "hoje", title: "Para hoje" },
  { id: "proximos", title: "Próximos prazos" },
];

export function summarizeNotices(items: TodayItem[]) {
  const groups = GROUPS.map((group) => {
    const all = items.filter((item) => item.group === group.id);
    const shown = all.slice(0, NOTICES_PER_GROUP);
    return { ...group, items: shown, rest: all.length - shown.length };
  }).filter((group) => group.items.length > 0);

  return {
    /** O número do sininho: só o que já passou ou é de hoje. */
    count: items.filter((item) => item.group === "atrasado" || item.group === "hoje").length,
    groups,
    stale: items.filter((item) => item.group === "parado").length,
  };
}
