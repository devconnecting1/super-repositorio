// Planos da mensalidade do SIGRA. Para mudar um nome ou um preço, é só aqui.
// Quem já assinou continua no valor antigo até o valor mudar no Asaas.

export const PLANS = [
  { id: "essencial", name: "Essencial", price: 199, summary: "Para quem está começando." },
  { id: "profissional", name: "Profissional", price: 399, summary: "Para quem já tem movimento todo dia." },
] as const;

/** Sem preço na tela: o valor é combinado na conversa e o administrador lança para a empresa. */
export const CUSTOM_PLAN = { name: "Empresarial", summary: "Valor combinado conforme a empresa." } as const;

/** Tirar quando cada plano passar a liberar coisas diferentes. */
export const SAME_SCREENS_NOTE = "Hoje os três planos liberam as mesmas telas.";

export type PlanId = (typeof PLANS)[number]["id"];

/** O plano de um valor cobrado. null quando o valor não é de nenhum plano (preço antigo, por exemplo). */
export function planName(value: number, agreed: number | null) {
  if (agreed !== null && value === agreed) return CUSTOM_PLAN.name;
  return PLANS.find((plan) => plan.price === value)?.name ?? null;
}
