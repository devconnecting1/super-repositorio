// Planos da mensalidade do SIGRA. Para mudar nome, preço ou o que cada um inclui, é só aqui.
// Quem já assinou continua no plano, no valor e no número de pessoas que contratou.

export type Feature = "pix" | "notas";

export const PLANS = [
  {
    id: "essencial",
    name: "Essencial",
    price: 249.9,
    summary: "Para quem trabalha sozinho.",
    seats: 1,
    features: [],
  },
  {
    // Preço proposto (e o do Avançado): falta confirmar antes de publicar.
    id: "profissional",
    name: "Profissional",
    price: 499.9,
    summary: "Para equipes pequenas que recebem todo mês.",
    seats: 3,
    features: ["pix"],
  },
  {
    id: "avancado",
    name: "Avançado",
    price: 749.9,
    summary: "Para equipes que emitem nota de serviço.",
    seats: 6,
    features: ["pix", "notas"],
  },
] as const satisfies readonly Plan[];

/** Sem preço na tela: o valor é combinado na conversa e o administrador lança para a empresa. */
export const CUSTOM_PLAN = {
  id: "empresarial",
  name: "Empresarial",
  summary: "Para empresas com mais de 6 pessoas.",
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

const FEATURE_TEXT: Record<Feature, string> = {
  pix: "Receba por Pix e boleto, com baixa automática*",
  notas: "Emita nota fiscal de serviço pelo SIGRA*",
};

/** O que todo plano tem. Só entra aqui o que existe e funciona hoje. */
const EVERY_PLAN = [
  "1 segmento, com os cadastros e os nomes dele",
  "Clientes com ficha e atalho para o WhatsApp",
  "Funil de vendas para acompanhar cada negócio",
  "Agenda com lembrete pronto para o WhatsApp, e tarefas",
  "Importar planilha, sem digitar tudo de novo",
  "Controle do que vence e do que atrasou*",
  "Finanças, arquivos e análises, conforme o segmento",
  "Suporte pelo WhatsApp",
];

export function seatsText(seats: number | null) {
  if (seats === null) return "Pessoas sem limite";
  return seats === 1 ? "1 pessoa" : `Até ${seats} pessoas`;
}

/** A lista inteira de cada cartão. Em destaque, o número de pessoas e o que o plano soma ao anterior. */
export function planItems(id: AnyPlanId): { text: string; highlight: boolean }[] {
  const all = [...PLANS, CUSTOM_PLAN];
  const index = all.findIndex((plan) => plan.id === id);
  const plan = all[index];
  const had: readonly Feature[] = all[index - 1]?.features ?? [];
  const seats = plan.seats && plan.seats > 1 ? `${seatsText(plan.seats)}, cada uma com o seu acesso` : null;

  return [
    { text: seats ?? seatsText(plan.seats), highlight: true },
    ...plan.features.map((feature) => ({ text: FEATURE_TEXT[feature], highlight: !had.includes(feature) })),
    ...EVERY_PLAN.map((text) => ({ text, highlight: false })),
  ];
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
