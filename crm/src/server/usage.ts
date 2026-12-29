import { formatDay } from "@/lib/brazil-date";
import { findPlan } from "@/lib/plans";

import { getTrialState } from "./billing/state";
import type { Session } from "./session";

/** Quanto a empresa de quem entrou usa do plano, ou null quando o banco não respondeu. */
export async function getPlanUsage({ db }: Session) {
  const { data, error } = await db.rpc("plan_usage").maybeSingle();
  return error ? null : data;
}

export type PlanUsage = NonNullable<Awaited<ReturnType<typeof getPlanUsage>>>;

/** De onde saem os limites: "Plano Profissional", "Teste grátis até 31/01/2026"... null quando não deu para saber. */
export async function getPlanLabel({ supabase }: Session) {
  const [{ data, error }, { trial }] = await Promise.all([
    supabase.from("subscriptions").select("plan, active_since").maybeSingle(),
    getTrialState(),
  ]);
  if (error) return null;
  if (data?.active_since) {
    const plan = findPlan(data.plan);
    return plan ? `Plano ${plan.name}` : "Assinatura ativa";
  }
  if (trial) return trial.daysLeft >= 0 ? `Teste grátis até ${formatDay(trial.endsAt)}` : "Teste grátis terminado";
  return "Sem assinatura";
}
