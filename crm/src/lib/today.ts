// O resumo "Hoje" do Início: o que está atrasado, o que é para hoje, os prazos que vêm e quem ficou sem retorno.
import type { AgendaKind, SavedEvent } from "@/app/(main)/dashboard/_components/module-agenda/data";
import { dueText, type RecordItem } from "@/app/(main)/dashboard/_components/records/data";
import type { Client } from "@/app/(main)/dashboard/clientes/_components/data";
import { type Charge, dueLabel } from "@/app/(main)/dashboard/cobrancas/_components/data";
import type { Task } from "@/app/(main)/dashboard/tasks/_components/company-data";
import { brazilDay, formatDay, todayInBrazil } from "@/lib/brazil-date";
import { situation } from "@/lib/follow-up";
import { findByName } from "@/lib/people";
import { formatCurrency } from "@/lib/utils";

export type TodayGroup = "atrasado" | "hoje" | "proximos" | "parado";

/** Quantos dias à frente os prazos entram no resumo. */
export const DEADLINE_WINDOW = 7;

interface Base {
  key: string;
  group: TodayGroup;
  /** A pessoa, quando o item é de alguém cadastrado. */
  personId?: string;
  /** Quem da equipe cuida dessa pessoa. */
  responsibleId?: string;
  name: string;
  phone?: string;
}

export type TodayItem =
  /** Um passo ou uma tarefa com prazo. Sem `taskId` é um exemplo da apresentação. */
  | (Base & { kind: "step"; title: string; due: string; taskId?: string })
  | (Base & { kind: "event"; subject: string; start: string; agenda: AgendaKind })
  | (Base & { kind: "charge"; charge: Charge })
  | (Base & { kind: "stale"; days: number; stage: string })
  /** Um prazo do escritório. `about` diz de quem e do que é; `days` é quanto falta (negativo: venceu). */
  | (Base & { kind: "deadline"; about: string; due: string; days: number; recordId: string; processId?: string });

export function todayItems({
  people,
  tasks,
  events,
  agenda,
  charges,
  finalStage,
  today,
  deadlines = [],
}: {
  /** Com o próximo passo e o último contato de cada um. */
  people: Client[];
  tasks: Task[];
  events: SavedEvent[];
  agenda: AgendaKind;
  /** Vazio quando o ramo não tem a tela Cobranças. */
  charges: Charge[];
  finalStage: string | undefined;
  today: string;
  /** Só onde há a tela Prazos (advocacia). */
  deadlines?: RecordItem[];
}): TodayItem[] {
  const byId = new Map(people.map((person) => [person.id, person]));
  const items: TodayItem[] = [];
  const listed = new Set<string>();

  for (const task of tasks) {
    if (task.doneAt || !task.due || task.due > today) continue;
    const person = task.clientId ? byId.get(task.clientId) : undefined;
    // Passo de quem não fechou não cobra ninguém.
    if (person?.lostOn) continue;
    if (person) listed.add(person.id);
    items.push({
      kind: "step",
      key: `task-${task.id}`,
      group: task.due < today ? "atrasado" : "hoje",
      personId: person?.id,
      responsibleId: person?.responsibleId,
      name: person?.name ?? task.title,
      phone: person?.phone,
      title: task.title,
      due: task.due,
      taskId: task.id,
    });
  }

  for (const event of events) {
    if (brazilDay(event.start) !== today) continue;
    const person = findByName(people, event.person);
    if (person) listed.add(person.id);
    items.push({
      kind: "event",
      key: `event-${event.id}`,
      group: "hoje",
      personId: person?.id,
      responsibleId: person?.responsibleId,
      name: event.person,
      phone: event.phone,
      subject: event.subject,
      start: event.start,
      agenda,
    });
  }

  for (const charge of charges) {
    if (charge.paid || charge.dueInDays > 0) continue;
    const person = findByName(people, charge.person);
    items.push({
      kind: "charge",
      key: `charge-${charge.id}`,
      group: charge.dueInDays < 0 ? "atrasado" : "hoje",
      personId: person?.id,
      responsibleId: person?.responsibleId,
      name: charge.person,
      phone: charge.phone,
      charge,
    });
  }

  for (const person of people) {
    const status = situation(person, finalStage, today);
    const base = { personId: person.id, responsibleId: person.responsibleId, name: person.name, phone: person.phone };
    if (status.kind === "stale") {
      items.push({
        ...base,
        kind: "stale",
        key: `stale-${person.id}`,
        group: "parado",
        days: status.days,
        stage: person.stage,
      });
    }
    // Na apresentação o passo de cada pessoa vem junto do cadastro, e não como tarefa.
    const due = status.kind === "late" || status.kind === "next" ? status.due : undefined;
    if ((status.kind === "late" || status.kind === "next") && due && due <= today && !listed.has(person.id)) {
      items.push({
        ...base,
        kind: "step",
        key: `step-${person.id}`,
        group: due < today ? "atrasado" : "hoje",
        title: status.title,
        due,
      });
    }
  }

  for (const deadline of deadlines) {
    const { due, dueInDays: days } = deadline;
    if (deadline.status === "Cumprido" || due === undefined || days === undefined || days > DEADLINE_WINDOW) continue;
    items.push({
      kind: "deadline",
      key: `deadline-${deadline.id}`,
      group: deadlineGroup(days),
      name: deadline.name,
      about: deadline.detail,
      due,
      days,
      recordId: deadline.id,
      processId: deadline.processId,
    });
  }

  return items.sort((a, b) => order(a).localeCompare(order(b)));
}

function deadlineGroup(days: number): TodayGroup {
  if (days < 0) return "atrasado";
  return days === 0 ? "hoje" : "proximos";
}

/**
 * "Meus": o que é de quem está olhando, mais o que não está ligado a nenhum cadastro (uma tarefa solta é de
 * todos). Cadastro sem responsável só aparece em "Da equipe".
 */
export function isMine(item: TodayItem, me: string) {
  return item.personId ? item.responsibleId === me : true;
}

/** Para onde o item leva: a ficha da pessoa ou, sem pessoa, a tela onde se resolve. */
export function todayHref(item: TodayItem, agendaPath: string) {
  if (item.personId) return `/dashboard/clientes/${item.personId}`;
  if (item.kind === "deadline") return item.processId ? `/dashboard/processos/${item.processId}` : "/dashboard/prazos";
  if (item.kind === "event") return agendaPath;
  if (item.kind === "charge") return "/dashboard/cobrancas";
  return "/dashboard/tasks";
}

const hour = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** A linha de baixo de cada item: o que é e para quando. */
export function todayDetail(item: TodayItem) {
  if (item.kind === "deadline") {
    return [item.about, `${dueText(item.days).toLowerCase()}, ${formatDay(item.due)}`].filter(Boolean).join(" · ");
  }
  if (item.kind === "event") return `${hour.format(new Date(item.start))} · ${item.subject}`;
  if (item.kind === "charge") return `${formatCurrency(item.charge.value)} · ${dueLabel(item.charge)}`;
  if (item.kind === "stale") return `Parado há ${item.days} dias · ${item.stage}`;
  const when = item.due === todayInBrazil() ? "para hoje" : `era para ${formatDay(item.due)}`;
  // Tarefa sem pessoa já tem o título em cima.
  return item.name === item.title ? `Tarefa ${when}` : `${item.title} · ${when}`;
}

/** Dentro de cada grupo: o mais antigo primeiro, os compromissos pela hora e quem parou há mais tempo. */
function order(item: TodayItem) {
  // Prazo é o que mais pesa: vem antes de tudo no grupo.
  if (item.kind === "deadline") return `0 0000 ${item.due}`;
  if (item.kind === "event") return `0 ${item.start}`;
  if (item.kind === "step") return `1 ${item.due}`;
  if (item.kind === "charge") return `1 ${item.charge.due ?? ""}`;
  return `2 ${String(100_000 - item.days).padStart(6, "0")}`;
}
