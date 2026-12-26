import { cache } from "react";

import { READ_ONLY_AFTER_DAYS, type Trial } from "@/lib/billing";
import { daysBetween, todayInBrazil } from "@/lib/brazil-date";

import { getSession } from "../session";

/** Dias de atraso da mensalidade de quem entrou. 0 em dia, sem assinatura ou na demonstração. */
export const getInvoiceDays = cache(async () => {
  const session = await getSession();
  if (!session) return 0;

  const { data } = await session.supabase
    .from("invoices")
    .select("due_date")
    .eq("status", "pendente")
    .order("due_date")
    .limit(1);
  // Se a leitura falhar, a tela não muda: quem barra de verdade são as regras do banco.
  const oldest = data?.[0];
  return oldest ? Math.max(0, daysBetween(oldest.due_date, todayInBrazil())) : 0;
});

/** O teste grátis de quem entrou e os cadastros de exemplo dele. */
export const getTrialState = cache(async (): Promise<{ trial: Trial | null; samples: boolean }> => {
  const session = await getSession();
  if (!session) return { trial: null, samples: false };

  // Numa leitura à parte: se as colunas ainda não existirem, o resto do painel continua funcionando.
  const [company, subscription] = await Promise.all([
    session.supabase.from("companies").select("trial_ends_at, samples_seeded_at, samples_removed_at").maybeSingle(),
    session.supabase.from("subscriptions").select("stripe_subscription_id").maybeSingle(),
  ]);
  const data = company.data;
  const samples = !!data?.samples_seeded_at && !data.samples_removed_at;
  const endsAt = data?.trial_ends_at;
  // Assinou, o teste deixa de valer.
  if (!endsAt || subscription.data?.stripe_subscription_id) return { trial: null, samples };
  return { trial: { endsAt, daysLeft: daysBetween(todayInBrazil(), endsAt) }, samples };
});

/** Igual a private.overdue_days() no banco: teste terminado vale 7 dias de atraso. */
export async function getOverdueDays() {
  const [days, { trial }] = await Promise.all([getInvoiceDays(), getTrialState()]);
  return trial && trial.daysLeft < 0 ? Math.max(days, READ_ONLY_AFTER_DAYS) : days;
}

/** O motivo de a conta estar só para leitura, para mostrar quando uma gravação é recusada. */
export async function readOnlyMessage() {
  if ((await getInvoiceDays()) >= READ_ONLY_AFTER_DAYS) {
    return "A mensalidade está atrasada e a conta está só para leitura. Pague em Assinatura.";
  }
  return "O teste grátis terminou e a conta está só para leitura. Nada foi apagado: assine em Assinatura para continuar.";
}
