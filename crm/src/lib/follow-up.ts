// O acompanhamento de cada pessoa: qual é o próximo passo e quem está parado.
import type { SegmentId } from "@/data/segments";
import { daysBetween } from "@/lib/brazil-date";

/** Sem próximo passo e sem contato há tantos dias, a pessoa aparece como parada. */
export const STALE_DAYS = 7;

export type NoteKind = "whatsapp" | "ligacao" | "pessoalmente" | "email" | "anotacao";

/** Como cada registro do histórico aparece. "Anotação" é interna: não conta como contato. */
export const NOTE_KINDS: { id: NoteKind; name: string }[] = [
  { id: "whatsapp", name: "WhatsApp" },
  { id: "ligacao", name: "Ligação" },
  { id: "pessoalmente", name: "Pessoalmente" },
  { id: "email", name: "E-mail" },
  { id: "anotacao", name: "Anotação" },
];

export interface NextStep {
  title: string;
  /** "2026-01-31"; sem ele, o passo não tem prazo. */
  due?: string;
}

export type Situation =
  | { kind: "late"; title: string; due: string }
  | { kind: "next"; title: string; due?: string }
  | { kind: "stale"; days: number }
  | { kind: "none" }
  | { kind: "closed" }
  | { kind: "lost"; reason: string };

/** O dia mais recente entre os que existem. */
export function latestDay(...days: (string | undefined)[]) {
  return days.reduce((latest, day) => (day && (!latest || day > latest) ? day : latest), undefined);
}

/** O passo mais próximo: primeiro o de prazo mais antigo (um atrasado ganha), por último os sem prazo. */
export function firstStep(steps: NextStep[]): NextStep | undefined {
  return [...steps].sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"))[0];
}

export function situation(
  person: {
    stage: string;
    next?: NextStep;
    lastContactDay?: string;
    lastStepDay?: string;
    lostOn?: string;
    lostReason?: string;
  },
  finalStage: string | undefined,
  today: string,
): Situation {
  const { next, lastContactDay, lastStepDay } = person;
  // Quem não fechou está fora: não atrasa nem fica parado.
  if (person.lostOn) return { kind: "lost", reason: person.lostReason ?? "" };
  if (next) {
    if (next.due && next.due < today) return { kind: "late", title: next.title, due: next.due };
    return { kind: "next", title: next.title, due: next.due };
  }
  // Quem já chegou à última etapa não precisa de retorno.
  if (person.stage === finalStage) return { kind: "closed" };
  // Parado é sem movimento: um passo concluído também tira da lista, mesmo sem contato registrado.
  const moved = latestDay(lastContactDay, lastStepDay);
  const days = moved ? daysBetween(moved, today) : 0;
  return days >= STALE_DAYS ? { kind: "stale", days } : { kind: "none" };
}

/** Sugestões para escrever o próximo passo. */
export function stepSuggestions(segment: SegmentId) {
  const common = ["Ligar", "Mandar mensagem no WhatsApp", "Enviar a proposta"];
  if (segment === "imobiliaria") return [...common, "Mandar fotos dos imóveis", "Pedir os documentos"];
  return common;
}
