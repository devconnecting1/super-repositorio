// Grava um erro no banco, pela função record_app_error, e cria ou atualiza o Issue dele quando ela pede.
// Usa um cliente próprio, sem o vigia de src/server/errors/watch.ts: uma falha aqui não pode virar outro aviso.
import { createClient } from "@supabase/supabase-js";

import {
  cleanName,
  cleanRoute,
  type ErrorLevel,
  type ErrorSource,
  errorFingerprint,
  isNoise,
  isOwnCode,
  scrub,
  stackFrames,
  TRAIL_MAX,
} from "@/lib/errors";
import type { Database, ErrorRow } from "@/lib/supabase/database.types";

import { issuesConfig, syncIssue } from "./issues";

export interface ErrorInput {
  level: ErrorLevel;
  source: ErrorSource;
  name: string;
  message: string;
  stack?: string;
  route?: string;
  release?: string;
  device?: string;
  trail?: string[];
}

export interface Recorded {
  item: ErrorRow;
  /** Hora de criar ou atualizar o Issue. */
  sync: boolean;
}

export function errorStore() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type ErrorStore = NonNullable<ReturnType<typeof errorStore>>;

/** Devolve null quando não gravou: barulho, limite de envios ou banco fora do ar. Nunca lança erro. */
export async function recordError(input: ErrorInput, ipHash?: string): Promise<Recorded | null> {
  try {
    const store = errorStore();
    if (!store || isNoise(input.name, input.message)) return null;

    const name = cleanName(input.name);
    const message = scrub(input.message);
    const route = cleanRoute(input.route ?? "");
    const frames = stackFrames(input.stack ?? "");
    const fingerprint = await errorFingerprint([
      input.level,
      input.source,
      name,
      message,
      // No navegador o mesmo componente quebra em várias telas; no servidor, a rota diz qual é o problema.
      input.source === "servidor" ? route : "",
    ]);

    const { data, error } = await store.rpc("record_app_error", {
      p_ip_hash: ipHash ?? null,
      p_error: {
        fingerprint,
        level: input.level,
        source: input.source,
        name,
        message,
        frames,
        route,
        release: /^[0-9a-f]{0,40}$/.test(input.release ?? "") ? (input.release ?? "") : "",
        device: (input.device ?? "").slice(0, 80),
        trail: (input.trail ?? []).map(cleanRoute).filter(Boolean).slice(-TRAIL_MAX),
        publishable: input.source === "servidor" || isOwnCode(frames),
        issues: issuesConfig() !== null,
      },
    });
    if (error || !data?.saved) return null;
    return { item: data.item, sync: data.sync };
  } catch {
    return null;
  }
}

/** Grava e, se for a hora, leva para o Issue. */
export async function recordAndSync(input: ErrorInput, ipHash?: string) {
  const recorded = await recordError(input, ipHash);
  const store = errorStore();
  if (recorded?.sync && store) await syncIssue(store, recorded.item);
}
