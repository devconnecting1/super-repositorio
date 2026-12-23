import type { Segment, SegmentId } from "@/data/segments";

export interface Client {
  id: number;
  name: string;
  phone: string;
  stage: string;
  origin: string;
  detail: string;
  lastContact: string;
}

/** O que mais importa saber de cada pessoa, conforme o ramo. */
export const DETAILS: Record<SegmentId, { label: string; values: string[] }> = {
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
};

const NAMES = [
  "Camila Rocha",
  "Bruno Teixeira",
  "Larissa Nogueira",
  "Diego Farias",
  "Patrícia Lemos",
  "Rafael Moreira",
  "Juliana Castro",
  "Thiago Barbosa",
  "Aline Siqueira",
  "Gustavo Prado",
];

const LAST_CONTACT = ["Hoje", "Ontem", "Há 3 dias", "Há 1 semana", "Há 2 semanas"];

/** Pessoas fictícias, com etapas e origens do próprio ramo. O DDD 00 não existe. */
export function sampleClients(segment: Segment): Client[] {
  const { values } = DETAILS[segment.id];
  return NAMES.map((name, index) => ({
    id: index + 1,
    name,
    phone: `(00) 90000-00${String(index + 1).padStart(2, "0")}`,
    stage: segment.stages[(index * 3) % segment.stages.length],
    origin: segment.channels[(index * 5) % segment.channels.length].name,
    detail: values[index % values.length],
    lastContact: LAST_CONTACT[index % LAST_CONTACT.length],
  }));
}
