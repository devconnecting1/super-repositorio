import type { Session } from "./session";

/** Quanto a empresa de quem entrou usa do plano, ou null quando o banco não respondeu. */
export async function getPlanUsage({ db }: Session) {
  const { data, error } = await db.rpc("plan_usage").maybeSingle();
  return error ? null : data;
}

export type PlanUsage = NonNullable<Awaited<ReturnType<typeof getPlanUsage>>>;
