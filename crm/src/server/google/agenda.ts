// A ligação entre a Agenda do SIGRA e a Google Agenda. O SIGRA é quem vale: uma falha no Google não
// desfaz o que foi salvo, só vira um aviso na tela.
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";

import type { Session } from "../session";
import { type GoogleEvent, listGoogleEvents, putGoogleEvent, removeGoogleEvent, type SigraEvent } from "./calendar";
import { isGoogleReady } from "./config";
import { accessTokenFor, type StoredConnection, storedConnections } from "./connections";

const FAILED = "Salvo no SIGRA, mas não consegui atualizar a Google Agenda.";
const BROKEN = "Salvo no SIGRA. A ligação com a Google Agenda caiu: conecte de novo em Integrações.";
/** Quantos compromissos já marcados vão para o Google na hora de conectar. */
const BACKFILL_LIMIT = 100;
const DAY_MS = 86_400_000;

type Change = { put: SigraEvent } | { remove: string };

async function apply(admin: SupabaseAdmin, row: StoredConnection, change: Change) {
  const token = await accessTokenFor(admin, row);
  if (!token) return BROKEN;
  if ("put" in change) await putGoogleEvent(token, change.put);
  else await removeGoogleEvent(token, change.remove);
}

/** Leva a mudança para a agenda de quem conectou na empresa. Devolve um aviso quando não deu. */
export async function syncAgenda({ account }: Session, change: Change) {
  const admin = createAdminClient();
  if (!admin || !isGoogleReady()) return undefined;

  const rows = await storedConnections(admin, "agenda", account.companyId);
  const results = await Promise.all(
    rows.map((row) =>
      apply(admin, row, change).catch((error: unknown) => {
        console.error("google: agenda", error instanceof Error ? error.message : error);
        return FAILED;
      }),
    ),
  );
  return results.find((result) => result !== undefined);
}

/** Os compromissos de hoje em diante, para irem ao Google assim que a pessoa conecta. */
export async function upcomingEvents({ db: supabase }: Session): Promise<SigraEvent[]> {
  const { data } = await supabase
    .from("events")
    .select("*")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(BACKFILL_LIMIT);
  // Os compromissos de exemplo do teste grátis não vão para a agenda de verdade de ninguém.
  return (data ?? [])
    .filter((row) => !row.sample)
    .map((row) => ({ id: row.id, subject: row.subject, person: row.person, startsAt: row.starts_at }));
}

/** Um de cada vez, para não passar do limite de pedidos do Google. */
export async function copyToAgenda(token: string, events: SigraEvent[]) {
  for (const event of events) {
    try {
      await putGoogleEvent(token, event);
    } catch (error) {
      console.error("google: agenda", error instanceof Error ? error.message : error);
    }
  }
}

export type AgendaFromGoogle =
  | { status: "off" }
  | { status: "disconnected" }
  | { status: "broken" }
  | { status: "failed"; email: string }
  | { status: "connected"; email: string; events: GoogleEvent[] };

/** O que a Agenda mostra da Google Agenda de quem entrou. */
export async function agendaFromGoogle(session: Session | null): Promise<AgendaFromGoogle> {
  const admin = createAdminClient();
  if (!session || !admin || !isGoogleReady()) return { status: "off" };

  const { userId, companyId } = session.account;
  const [row] = await storedConnections(admin, "agenda", companyId, userId);
  if (!row) return { status: "disconnected" };

  try {
    const token = await accessTokenFor(admin, row);
    if (!token) return { status: "broken" };
    const now = Date.now();
    const events = await listGoogleEvents(token, new Date(now - 60 * DAY_MS), new Date(now + 180 * DAY_MS));
    return { status: "connected", email: row.google_email, events };
  } catch (error) {
    console.error("google: agenda", error instanceof Error ? error.message : error);
    return { status: "failed", email: row.google_email };
  }
}
