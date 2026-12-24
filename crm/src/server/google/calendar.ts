// Os pedidos à Google Agenda, sempre na agenda principal de quem conectou.
import { GOOGLE_TIMEOUT_MS, GoogleError } from "./oauth";

const EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
/** Marca os eventos criados pelo SIGRA: o código deles no Google começa assim. */
const OWN_PREFIX = "sigra";
/** Quanto dura cada compromisso no SIGRA. */
const DURATION_MS = 45 * 60_000;

export interface SigraEvent {
  id: string;
  subject: string;
  person: string;
  startsAt: string;
}

export interface GoogleEvent {
  id: string;
  title: string;
  /** Data e hora, ou só o dia quando é o dia inteiro. */
  start: string;
  end?: string;
  allDay: boolean;
  link?: string;
}

/** O mesmo compromisso tem sempre o mesmo código no Google, então nunca se repete lá. */
function googleEventId(eventId: string) {
  const id = `${OWN_PREFIX}${eventId.replaceAll("-", "").toLowerCase()}`;
  // O código entra no endereço do pedido: só passa o formato esperado.
  if (!/^sigra[0-9a-f]{32}$/.test(id)) throw new GoogleError("agenda: código inválido");
  return id;
}

const eventUrl = (id: string) => `${EVENTS_URL}/${encodeURIComponent(id)}`;

function call(token: string, url: string, method: string, body?: unknown) {
  return fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    cache: "no-store",
  });
}

/** Cria o compromisso na Google Agenda ou, se ele já está lá, atualiza. */
export async function putGoogleEvent(token: string, event: SigraEvent) {
  const id = googleEventId(event.id);
  const start = new Date(event.startsAt);
  const body = {
    summary: `${event.subject}: ${event.person}`,
    description: "Marcado no SIGRA.",
    start: { dateTime: start.toISOString() },
    end: { dateTime: new Date(start.getTime() + DURATION_MS).toISOString() },
    status: "confirmed",
  };

  const created = await call(token, EVENTS_URL, "POST", { id, ...body });
  if (created.ok) return;
  // 409: o código já existe na agenda, mesmo que o evento tenha sido apagado por lá.
  if (created.status === 409) {
    const updated = await call(token, eventUrl(id), "PATCH", body);
    if (updated.ok) return;
    throw new GoogleError(`agenda: ${updated.status}`);
  }
  throw new GoogleError(`agenda: ${created.status}`);
}

export async function removeGoogleEvent(token: string, eventId: string) {
  const response = await call(token, eventUrl(googleEventId(eventId)), "DELETE");
  // 404 e 410: já não estava lá.
  if (!response.ok && response.status !== 404 && response.status !== 410) {
    throw new GoogleError(`agenda: ${response.status}`);
  }
}

interface ApiEvent {
  id: string;
  status?: string;
  summary?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

/** Os eventos da pessoa no período, sem os que o próprio SIGRA criou. Nada disso é guardado. */
export async function listGoogleEvents(token: string, from: Date, to: Date): Promise<GoogleEvent[]> {
  const url = new URL(EVENTS_URL);
  url.search = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "500",
    fields: "items(id,status,summary,htmlLink,start,end)",
  }).toString();

  const response = await call(token, url.href, "GET");
  if (!response.ok) throw new GoogleError(`agenda: ${response.status}`);
  const data = (await response.json()) as { items?: ApiEvent[] };

  return (data.items ?? []).flatMap((item) => {
    const start = item.start?.dateTime ?? item.start?.date;
    if (!start || item.status === "cancelled" || item.id.startsWith(OWN_PREFIX)) return [];
    return [
      {
        id: item.id,
        title: item.summary?.trim() || "(sem título)",
        start,
        end: item.end?.dateTime ?? item.end?.date,
        allDay: !item.start?.dateTime,
        link: item.htmlLink,
      },
    ];
  });
}
