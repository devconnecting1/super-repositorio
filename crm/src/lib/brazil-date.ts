import { differenceInCalendarDays, parseISO } from "date-fns";

/** O dia de hoje no Brasil, como "2026-01-31". O servidor roda em outro fuso. */
export function todayInBrazil() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** O dia no Brasil de um momento gravado, como "2026-01-31". */
export function brazilDay(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(value));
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

const BRAZIL = "America/Sao_Paulo";

/** O mês de um momento no Brasil, como "2026-01". Datas sem hora ("2026-01-31") não mudam de fuso. */
export function monthKey(value: string | Date) {
  if (typeof value === "string" && value.length === 10) return value.slice(0, 7);
  return new Intl.DateTimeFormat("en-CA", { timeZone: BRAZIL }).format(new Date(value)).slice(0, 7);
}

/** Os últimos meses até este, do mais antigo para o atual: "jul", "ago"... */
export function lastMonths(count: number) {
  const [year, month] = todayInBrazil().split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - count + index, 1));
    const label = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(date);
    return { key: date.toISOString().slice(0, 7), label: label.replace(".", "") };
  });
}

/** "qui, 24/12 às 10:00", no horário do Brasil, igual no servidor e no navegador. */
export function formatWhen(value: string) {
  const date = new Date(value);
  const day = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: BRAZIL,
  }).format(date);
  const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: BRAZIL }).format(date);
  return `${day.replace(".", "")} às ${time}`;
}

/** "31/01/2026" de um dia "2026-01-31". */
export function formatDay(value: string) {
  return value.split("-").reverse().join("/");
}

/**
 * O mesmo instante com o relógio do Brasil, para textos montados com date-fns. Sem isto o servidor (em UTC)
 * escreve um horário e o navegador outro, e o link que já veio do servidor não é corrigido na tela.
 */
export function brazilClock(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === type)?.value);
  return new Date(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"));
}
