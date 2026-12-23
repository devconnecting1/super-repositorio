import { cache } from "react";

import { daysBetween, todayInBrazil } from "@/lib/brazil-date";

import { getSession } from "../session";

/** Dias de atraso da mensalidade de quem entrou. 0 em dia, sem assinatura ou na demonstração. */
export const getOverdueDays = cache(async () => {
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
