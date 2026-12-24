import { brazilDay } from "@/lib/brazil-date";
import type { NextStep, NoteKind } from "@/lib/follow-up";

import type { AgendaKind, SavedEvent } from "../../../_components/module-agenda/data";
import type { Task } from "../../../tasks/_components/company-data";
import type { Client } from "../../_components/data";

export interface Note {
  id: string;
  kind: NoteKind;
  body: string;
  /** O dia do contato, "2026-01-31". */
  day: string;
  createdAt: string;
}

/** Um compromisso da pessoa, com a tela em que foi marcado. */
export interface PersonEvent extends SavedEvent {
  agenda: AgendaKind;
}

/** Tudo o que a ficha mostra de uma pessoa. */
export interface FichaData {
  person: Client;
  notes: Note[];
  tasks: Task[];
  events: PersonEvent[];
  /** Há outro cadastro com o mesmo nome: os compromissos, guardados só com o nome, ficam de fora. */
  sharedName: boolean;
}

/** Visitas e atendimentos guardam o assunto; a visita diz também o que é. */
export function eventTitle(event: PersonEvent) {
  return event.agenda === "visitas" ? `Visita: ${event.subject}` : event.subject;
}

export function eventStep(event: PersonEvent): NextStep {
  return { title: eventTitle(event), due: brazilDay(event.start) };
}
