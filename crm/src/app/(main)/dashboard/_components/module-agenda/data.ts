import { addDays, set } from "date-fns";

import { SAMPLE_NAMES } from "@/data/sample-names";
import { format } from "@/lib/date";
import { firstName } from "@/lib/whatsapp";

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
  subject: string;
  person: string;
  /** Do cadastro com o mesmo nome em Clientes. Os exemplos não têm. */
  phone?: string;
}

/** Um compromisso como vem do banco; o horário só vira data no navegador, no fuso de quem usa. */
export interface SavedEvent {
  id: string;
  subject: string;
  person: string;
  start: string;
  phone?: string;
}

export function agendaEvent(id: string, subject: string, person: string, start: Date, phone?: string): AgendaEvent {
  const end = new Date(start.getTime() + 45 * 60_000);
  return { id, title: `${subject}: ${person}`, start, end, subject, person, phone };
}

/** Os próximos compromissos da semana, para lembrar quem vem. */
export function upcoming(events: AgendaEvent[], now: Date) {
  const limit = now.getTime() + 7 * 86_400_000;
  return events
    .filter((event) => event.start >= now && event.start.getTime() <= limit)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, 8);
}

/** O lembrete que a pessoa envia pelo próprio WhatsApp. */
export function reminderText(kind: AgendaKind, event: AgendaEvent, company: string | null) {
  const day = format(event.start, "EEEE, dd/MM");
  const time = format(event.start, "HH:mm");
  const what = kind === "visitas" ? `visita (${event.subject})` : event.subject.toLowerCase();
  const from = company ? `Um lembrete de ${company}` : "Um lembrete";
  return `Oi, ${firstName(event.person)}! ${from}: ${what}, ${day}, às ${time}. Você confirma?`;
}

// Dias a partir de hoje e hora, para sempre haver compromissos nos próximos dias.
export const SLOTS: [day: number, hour: number, minute: number][] = [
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
