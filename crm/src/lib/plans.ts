// Planos da mensalidade do SIGRA. Para mudar nome, preço ou o que cada um inclui, é só aqui.
// Quem já assinou continua no plano, no valor e no número de pessoas que contratou.

export type Feature = "pix" | "notas";

export const PLANS = [
  {
    id: "essencial",
    name: "Essencial",
    price: 199,
    summary: "Para quem está começando.",
    seats: 2,
    features: [],
  },
  {
    id: "profissional",
    name: "Profissional",
    price: 399,
    summary: "Para quem recebe dos clientes todo mês.",
    seats: 5,
    features: ["pix"],
  },
  {
    // Nome e preço propostos: falta confirmar antes de publicar.
    id: "avancado",
    name: "Avançado",
    price: 599,
    summary: "Para equipes que emitem nota de serviço.",
    seats: 15,
    features: ["pix", "notas"],
  },
] as const satisfies readonly Plan[];

/** Sem preço na tela: o valor é combinado na conversa e o administrador lança para a empresa. */
export const CUSTOM_PLAN = {
  id: "empresarial",
  name: "Empresarial",
  summary: "Valor combinado conforme a empresa.",
  seats: null,
  features: ["pix", "notas"],
} as const satisfies Omit<Plan, "price">;

export interface Plan {
  id: string;
  name: string;
  /** Por mês, em reais. */
  price: number;
  summary: string;
  /** Quantas pessoas entram, contando o dono. null é sem limite. */
  seats: number | null;
  features: readonly Feature[];
}

export type PlanId = (typeof PLANS)[number]["id"];
export type AnyPlanId = PlanId | typeof CUSTOM_PLAN.id;
export const ALL_PLAN_IDS: readonly AnyPlanId[] = [...PLANS.map((plan) => plan.id), CUSTOM_PLAN.id];

const FEATURE_TEXT: Record<Feature, string> = {
  pix: "Pix e boleto com baixa automática*",
  notas: "Nota fiscal de serviço*",
};

/** O que todo plano tem, em qualquer ramo. */
const EVERY_PLAN = ["Clientes, funil de vendas, agenda e tarefas", "Os cadastros do seu ramo", "Importar planilha"];

export function seatsText(seats: number | null) {
  return seats === null ? "Pessoas sem limite" : `Até ${seats} pessoas`;
}

/** As linhas de cada cartão. A partir do segundo, só o que ele soma ao anterior. */
export function planItems(id: AnyPlanId): { after: string | null; items: string[] } {
  const all = [...PLANS, CUSTOM_PLAN];
  const index = all.findIndex((plan) => plan.id === id);
  const plan = all[index];
  const previous = index > 0 ? all[index - 1] : null;
  const had: readonly Feature[] = previous?.features ?? [];
  const added = plan.features.filter((feature) => !had.includes(feature)).map((feature) => FEATURE_TEXT[feature]);
  const items = [seatsText(plan.seats), ...(previous ? [] : EVERY_PLAN), ...added];
  return { after: previous?.name ?? null, items };
}

export function findPlan(id: string | null | undefined) {
  return [...PLANS, CUSTOM_PLAN].find((plan) => plan.id === id) ?? null;
}

/** O primeiro plano que tem o recurso, para dizer a partir de qual ele vem. */
export function firstPlanWith(feature: Feature) {
  return PLANS.find((plan) => (plan.features as readonly Feature[]).includes(feature))?.name ?? CUSTOM_PLAN.name;
}

/** O plano de um valor cobrado. null quando o valor não é de nenhum plano (preço antigo, por exemplo). */
export function planName(value: number, agreed: number | null) {
  if (agreed !== null && value === agreed) return CUSTOM_PLAN.name;
  return PLANS.find((plan) => plan.price === value)?.name ?? null;
}
