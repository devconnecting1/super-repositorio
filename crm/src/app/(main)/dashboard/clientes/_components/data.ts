import { addDays, format, parseISO } from "date-fns";

import { SAMPLE_NAMES } from "@/data/sample-names";
import { type Segment, type SegmentId, withDeveloper } from "@/data/segments";
import { todayInBrazil } from "@/lib/brazil-date";
import type { NextStep } from "@/lib/follow-up";
import { SAMPLE_TEAM } from "@/lib/team";

export interface Client {
  id: string;
  name: string;
  phone: string;
  stage: string;
  origin: string;
  detail: string;
  lastContact: string;
  /** O dia do último contato, "2026-01-31". */
  lastContactDay?: string;
  /** O dia do último passo concluído. */
  lastStepDay?: string;
  /** A tarefa ou a visita que vem primeiro. */
  next?: NextStep;
  /** Quem da equipe cuida desta pessoa. */
  responsibleId?: string;
  /** O dia em que foi marcado como "não fechou": sai do funil até ser reaberto. */
  lostOn?: string;
  lostReason?: string;
  /** Quando foi cadastrado. Os exemplos não têm. */
  createdAt?: string;
}

/** O que mais importa saber de cada pessoa, conforme o segmento. */
export const DETAILS: Record<SegmentId, { label: string; values: string[] }> = withDeveloper({
  loja: { label: "Última compra", values: ["Tênis de corrida", "Mochila", "Jaqueta", "Relógio"] },
  escola: { label: "Curso", values: ["Inglês", "Informática", "Reforço escolar", "Música"] },
  advocacia: { label: "Área", values: ["Trabalhista", "Família", "Consumidor", "Previdenciário"] },
  imobiliaria: { label: "Procura", values: ["Apartamento de 2 quartos", "Casa com quintal", "Sala comercial"] },
  clinica: { label: "Convênio", values: ["Particular", "Vida Serena", "Bem Cuidar"] },
  salao: { label: "Último serviço", values: ["Corte", "Coloração", "Barba", "Escova"] },
  restaurante: { label: "Costuma pedir", values: ["Entrega", "Mesa", "Retirada", "Marmita"] },
  academia: { label: "Plano", values: ["Mensal", "Trimestral", "Anual"] },
  oficina: { label: "Veículo", values: ["Hatch 2018", "Sedã 2020", "Moto 160", "Picape 2016"] },
  assistencia: { label: "Aparelho", values: ["Notebook", "Celular", "Impressora", "Computador"] },
  outro: { label: "Interesse", values: ["Consultoria", "Instalação", "Manutenção", "Treinamento"] },
});

const LAST_CONTACT = ["Hoje", "Ontem", "Há 3 dias", "Há 1 semana", "Há 2 semanas"];
const LAST_CONTACT_DAYS = [0, 1, 3, 7, 14];

/** Próximo passo de exemplo, com o prazo em dias a partir de hoje. Há quem esteja atrasado ou sem nada. */
const SAMPLE_STEPS: ([title: string, inDays: number] | null)[] = [
  ["Ligar para confirmar", 1],
  ["Enviar a proposta", -1],
  null,
  ["Mandar mensagem no WhatsApp", 3],
  null,
];

/** Um dia a partir de hoje no Brasil; negativo é passado. */
export function dayFromToday(days: number) {
  return format(addDays(parseISO(todayInBrazil()), days), "yyyy-MM-dd");
}

/** Pessoas fictícias, com etapas e origens do próprio segmento. O DDD 00 não existe. */
export function sampleClients(segment: Segment): Client[] {
  const { values } = DETAILS[segment.id];
  return SAMPLE_NAMES.map((name, index) => {
    const step = SAMPLE_STEPS[index % SAMPLE_STEPS.length];
    return {
      id: String(index + 1),
      name,
      phone: `(00) 90000-00${String(index + 1).padStart(2, "0")}`,
      stage: segment.stages[(index * 3) % segment.stages.length],
      origin: segment.channels[index % segment.channels.length].name,
      detail: values[index % values.length],
      lastContact: LAST_CONTACT[index % LAST_CONTACT.length],
      lastContactDay: dayFromToday(-LAST_CONTACT_DAYS[index % LAST_CONTACT_DAYS.length]),
      next: step ? { title: step[0], due: dayFromToday(step[1]) } : undefined,
      responsibleId: SAMPLE_TEAM[index % SAMPLE_TEAM.length].id,
    };
  });
}
