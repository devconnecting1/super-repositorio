import { addDays, set } from "date-fns";

import { SAMPLE_NAMES } from "@/data/sample-names";

export type AgendaKind = "atendimentos" | "visitas";

interface AgendaConfig {
  title: string;
  description: string;
  add: string;
  what: string;
  subjects: string[];
}

export const AGENDAS: Record<AgendaKind, AgendaConfig> = {
  atendimentos: {
    title: "Atendimentos",
    description: "Consultas, retornos e exames marcados.",
    add: "Novo atendimento",
    what: "Tipo de atendimento",
    subjects: ["Consulta", "Retorno", "Exame"],
  },
  visitas: {
    title: "Visitas",
    description: "Visitas marcadas para conhecer os imóveis.",
    add: "Nova visita",
    what: "Imóvel",
    subjects: ["Apto de 2 quartos", "Casa com quintal", "Sala comercial"],
  },
};

export interface AgendaEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
}

/** Um compromisso como vem do banco; o horário só vira data no navegador, no fuso de quem usa. */
export interface SavedEvent {
  id: string;
  subject: string;
  person: string;
  start: string;
}

export function agendaEvent(id: string, subject: string, person: string, start: Date): AgendaEvent {
  return { id, title: `${subject}: ${person}`, start, end: new Date(start.getTime() + 45 * 60_000) };
}

// Dias a partir de hoje e hora, para sempre haver compromissos nos próximos dias.
const SLOTS: [day: number, hour: number, minute: number][] = [
  [0, 9, 0],
  [0, 14, 30],
  [1, 10, 0],
  [2, 8, 30],
  [2, 16, 0],
  [4, 11, 0],
  [5, 15, 0],
  [-2, 9, 30],
  [-6, 14, 0],
  [9, 10, 30],
];

export function sampleEvents(kind: AgendaKind): AgendaEvent[] {
  const { subjects } = AGENDAS[kind];
  const today = new Date();
  return SLOTS.map(([day, hours, minutes], index) =>
    agendaEvent(
      String(index + 1),
      subjects[index % subjects.length],
      SAMPLE_NAMES[index],
      set(addDays(today, day), { hours, minutes, seconds: 0, milliseconds: 0 }),
    ),
  );
}
