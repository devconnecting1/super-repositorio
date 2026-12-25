// Quem não fechou: os motivos que cada segmento oferece.
import type { SegmentId } from "@/data/segments";

const COMMON = ["Preço", "Parou de responder", "Escolheu outro lugar", "Desistiu por enquanto"];

const OWN: Partial<Record<SegmentId, string[]>> = {
  escola: ["Horário não serviu"],
  advocacia: ["Fora da área do escritório"],
  imobiliaria: ["Não achou o imóvel", "Crédito não aprovado"],
  clinica: ["Horário não serviu"],
  salao: ["Horário não serviu"],
  academia: ["Horário não serviu"],
};

export const OTHER_REASON = "Outro motivo";

export function lostReasons(segment: SegmentId) {
  return [...COMMON, ...(OWN[segment] ?? []), OTHER_REASON];
}

/** O texto que fica no histórico da pessoa. */
export function lostNote(reason: string, detail: string) {
  return detail ? `Não fechou: ${reason}. ${detail}` : `Não fechou: ${reason}.`;
}

/** Quantos não fecharam por cada motivo, do mais comum ao menos comum. */
export function countReasons(people: { lostOn?: string; lostReason?: string }[]) {
  const counts = new Map<string, number>();
  for (const person of people) {
    if (!person.lostOn) continue;
    const reason = person.lostReason ?? OTHER_REASON;
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
