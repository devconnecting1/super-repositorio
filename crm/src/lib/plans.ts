// Planos da mensalidade do SIGRA. Para mudar nome, preço ou o que cada um soma, é só aqui.
// O que o primeiro plano já traz sai do menu de cada segmento (plan-segments.ts).
// Quem já assinou continua no plano, no valor e nos limites que contratou.

export type Feature = "pix" | "notas";

export const PLANS = [
  {
    id: "essencial",
    name: "Essencial",
    price: 429.9,
    summary: "Para quem trabalha sozinho.",
    seats: 1,
    photos: 5,
    video: false,
    storageGb: 5,
    downloadGb: 10,
    performance: "Padrão",
    features: [],
  },
  {
    id: "profissional",
    name: "Profissional",
    price: 599.9,
    summary: "Para uma equipe pequena.",
    seats: 3,
    photos: 10,
    video: true,
    storageGb: 10,
    downloadGb: 20,
    performance: "Reforçado",
    features: ["pix"],
  },
  {
    id: "avancado",
    name: "Avançado",
    price: 899.9,
    summary: "Para uma equipe que está crescendo.",
    seats: 5,
    photos: 25,
    video: true,
    storageGb: 20,
    downloadGb: 40,
    performance: "Reforçado",
    features: ["pix", "notas"],
  },
] as const satisfies readonly Plan[];

/** Sem preço na tela: o valor é combinado na conversa e o administrador lança para a empresa. */
export const CUSTOM_PLAN = {
  id: "empresarial",
  name: "Empresarial",
  summary: "Para empresas maiores.",
  seats: null,
  photos: null,
  video: true,
  storageGb: null,
  downloadGb: null,
  performance: "Sob medida",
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
  /** Fotos em cada imóvel. null é combinado na conversa (vale o teto do SIGRA). O banco barra a que passa. */
  photos: number | null;
  /** 1 vídeo por imóvel, por link do YouTube: não ocupa o espaço do plano. */
  video: boolean;
  /** Para fotos e arquivos. null é combinado na conversa. O banco barra o envio que passa. */
  storageGb: number | null;
  /** Downloads por mês. O SIGRA não barra: acompanha, porque a franquia é dividida com os outros clientes. */
  downloadGb: number | null;
  /** O tamanho do servidor de cada cliente: "Padrão" é o Micro do Supabase, "Reforçado" é o Small. */
  performance: "Padrão" | "Reforçado" | "Sob medida";
  features: readonly Feature[];
}

/** O que vem em cada projeto do Supabase, igual em todos os planos. */
export const RECORDS_GB = 8;
export const BACKUP_DAYS = 7;

export type PlanId = (typeof PLANS)[number]["id"];
export type AnyPlanId = PlanId | typeof CUSTOM_PLAN.id;

export function seatsText(seats: number | null) {
  if (seats === null) return "Pessoas sem limite";
  return seats === 1 ? "1 pessoa" : `Até ${seats} pessoas`;
}

/** Quantas pessoas o cartão mostra perto do preço. */
export function seatsLabel(id: AnyPlanId) {
  const plan = findPlan(id);
  if (plan?.seats) return seatsText(plan.seats);
  return `Mais de ${PLANS[PLANS.length - 1].seats} pessoas`;
}

export interface PlanAdds {
  /** O que o plano soma ao anterior, em qualquer segmento. */
  items: string[];
  /** O que só entra no segmento que tem a tela Cobranças. */
  charges: string[];
  /** O nome do que falta no segmento sem essa tela. */
  without: string | null;
  /** A letra pequena no pé do cartão; a de Cobranças só aparece para quem tem a tela. */
  note: string | null;
  chargesNote: string | null;
}

/** Só entra aqui o que existe e funciona hoje. O que o primeiro plano tem sai do segmento (plan-segments.ts). */
export const PLAN_ADDS: Record<AnyPlanId, PlanAdds> = {
  essencial: { items: [], charges: [], without: null, note: "Cada conta usa um segmento.", chargesNote: null },
  profissional: {
    items: [
      `Mais ${PLANS[1].seats - PLANS[0].seats} pessoas, cada uma com o seu acesso`,
      "Resumo do dia separado entre o seu e o da equipe",
    ],
    charges: [
      "Pix e boleto gerados em cada cobrança",
      "Baixa automática quando o cliente paga",
      "Aviso ao cliente por e-mail, SMS ou WhatsApp",
    ],
    without: "Pix e boleto",
    note: null,
    chargesNote: "Pix e boleto saem da conta Asaas da sua empresa, que cobra as taxas dele.",
  },
  avancado: {
    items: [`Mais ${PLANS[2].seats - PLANS[1].seats} pessoas na equipe`],
    charges: [
      "Nota fiscal de serviço emitida a partir da cobrança",
      "PDF e XML da nota para mandar ao cliente",
      "Cancelamento da nota pelo próprio SIGRA",
    ],
    without: "nota fiscal",
    note: null,
    chargesNote: "A nota sai pela conta Asaas da sua empresa, que cobra por nota.",
  },
  empresarial: {
    items: ["Mais pessoas na equipe", "Espaço, fotos, downloads e valor combinados conforme o tamanho da empresa"],
    charges: [],
    without: null,
    note: null,
    chargesNote: null,
  },
};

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
