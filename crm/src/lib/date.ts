import { formatDistanceToNow as distanceToNow, format as formatDate, parse as parseDate } from "date-fns";
import { ptBR } from "date-fns/locale";

export function format(...[date, pattern, options]: Parameters<typeof formatDate>) {
  return formatDate(date, pattern, { locale: ptBR, ...options });
}

export function formatDistanceToNow(...[date, options]: Parameters<typeof distanceToNow>) {
  return distanceToNow(date, { locale: ptBR, ...options });
}

export function parse(value: string, pattern: string, referenceDate: Date) {
  return parseDate(value, pattern, referenceDate, { locale: ptBR });
}
