import { differenceInCalendarDays, parseISO } from "date-fns";

/** O dia de hoje no Brasil, como "2026-01-31". O servidor roda em outro fuso. */
export function todayInBrazil() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Quantos dias vão de um dia a outro, os dois no formato "2026-01-31". */
export function daysBetween(from: string, to: string) {
  return differenceInCalendarDays(parseISO(to), parseISO(from));
}

/** Há quanto tempo foi um dia: "Hoje", "Ontem", "Há 3 dias"... */
export function sinceLabel(day: string) {
  const days = daysBetween(day, todayInBrazil());
  if (days <= 0) return "Hoje";
  if (days === 1) return "Ontem";
  if (days < 7) return `Há ${days} dias`;
  if (days < 14) return "Há 1 semana";
  if (days < 60) return `Há ${Math.floor(days / 7)} semanas`;
  return `Há ${Math.floor(days / 30)} meses`;
}
