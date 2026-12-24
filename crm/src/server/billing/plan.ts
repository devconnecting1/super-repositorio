// O plano de quem entrou e o que ele libera. Sem assinatura, nada é limitado.
import { cache } from "react";

import { type Feature, findPlan, firstPlanWith, seatsText } from "@/lib/plans";
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import { getSession } from "../session";

export const getPlan = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const { data } = await session.supabase
    .from("subscriptions")
    .select("asaas_subscription_id, plan, seats")
    .maybeSingle();
  const plan = data?.asaas_subscription_id ? findPlan(data.plan) : null;
  // O número de pessoas vale o que foi contratado, que é o mesmo que o banco cobra nos convites.
  return plan && { id: plan.id, name: plan.name, features: plan.features as readonly Feature[], seats: data?.seats };
});

/** A frase para recusar um recurso que o plano não tem, ou null quando pode usar. */
export async function planRefusal(feature: Feature) {
  const plan = await getPlan();
  if (!plan || plan.features.includes(feature)) return null;
  const what = feature === "pix" ? "Pix e boleto automáticos vêm" : "A nota fiscal de serviço vem";
  return `${what} a partir do plano ${firstPlanWith(feature)}. Para mudar de plano, fale pelo WhatsApp.`;
}

/** A frase para recusar um plano onde a equipe de hoje não cabe, ou null quando cabe. */
export async function seatsRefusal(
  admin: SupabaseAdmin,
  companyId: string,
  plan: { name: string; seats: number | null },
) {
  if (plan.seats === null) return null;
  const members = admin.from("company_members").select("user_id", { count: "exact", head: true });
  const { count, error } = await members.eq("company_id", companyId);
  if (error || count === null) return "Não consegui conferir a equipe. Tente de novo em instantes.";
  if (count <= plan.seats) return null;
  const limit = seatsText(plan.seats).toLowerCase();
  return `A conta tem ${count} pessoas, e o plano ${plan.name} é para ${limit}. Escolha um plano maior ou tire alguém em Equipe.`;
}
