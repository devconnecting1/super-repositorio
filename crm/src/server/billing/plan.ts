// O plano de quem entrou e o que ele libera. Sem assinatura, nada é limitado.
import { cache } from "react";

import { type Feature, findPlan, firstPlanWith } from "@/lib/plans";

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
