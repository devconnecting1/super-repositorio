// O começo do teste grátis. Só com a assinatura aberta (chaves da Stripe no servidor): sem ela, nada muda.
import { addDays, format, parseISO } from "date-fns";

import { TRIAL_DAYS } from "@/lib/billing";
import { todayInBrazil } from "@/lib/brazil-date";
import { createAdminClient } from "@/lib/supabase/admin";

import { billingConfig } from "./billing/config";

/** Chamado logo depois do cadastro de uma empresa nova. Convidados entram na empresa que já existe. */
export async function startTrial(userId: string) {
  const admin = createAdminClient();
  if (!billingConfig() || !admin) return;

  const member = await admin.from("company_members").select("company_id, role").eq("user_id", userId).maybeSingle();
  if (member.data?.role !== "owner") return;
  const endsAt = format(addDays(parseISO(todayInBrazil()), TRIAL_DAYS), "yyyy-MM-dd");
  const saved = await admin
    .from("companies")
    .update({ trial_ends_at: endsAt })
    .eq("id", member.data.company_id)
    .is("trial_ends_at", null);
  // Sem a data, a conta fica com acesso livre, como antes; o cadastro não pode falhar por causa disso.
  if (saved.error) console.error("teste grátis: não consegui marcar a data", saved.error.message);
}
