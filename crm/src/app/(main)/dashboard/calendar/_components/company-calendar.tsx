"use client";

import { useState } from "react";

import Link from "next/link";

import { useCalendarController } from "@fullcalendar/react";

import { useAccount } from "@/lib/account-context.client";
import { formatDay } from "@/lib/brazil-date";
import { format } from "@/lib/date";
import { INTEGRATIONS_PATH } from "@/lib/google";
import { useSave } from "@/lib/use-save.client";
import { addEvent, deleteEvent, moveEvent } from "@/server/data-actions";
import type { AgendaFromGoogle } from "@/server/google/agenda";

import { type BoardEvent, CalendarBoard, useInBrowser } from "../../_components/module-agenda/calendar-board";
import {
  type AgendaKind,
  agendaEvent,
  reminderText,
  type SavedEvent,
  upcoming,
} from "../../_components/module-agenda/data";
import { EventDetails, type EventSummary, NewEvent } from "../../_components/module-agenda/event-dialogs";
import { Reminders } from "../../_components/module-agenda/module-agenda";
import { PageTitle } from "../../_components/stats";
import type { Task } from "../../tasks/_components/company-data";

export interface Deadline {
  id: string;
  title: string;
  /** "2026-01-31" */
  due: string;
}

/** A agenda da empresa: compromissos, tarefas com data e prazos no mesmo calendário. */
export function CompanyCalendar({
  kind,
  add,
  what,
  options,
  suggestions,
  saved: stored,
  tasks,
  deadlines,
  google,
  demo = false,
}: {
  kind: AgendaKind;
  add: string;
  what: string;
  options?: string[];
  suggestions: { subjects?: string[]; people?: string[] };
  saved: SavedEvent[];
  tasks: Task[];
  deadlines: Deadline[];
  /** A ligação com a Google Agenda de quem entrou. */
  google: AgendaFromGoogle;
  /** Modo apresentação: marcar e excluir mudam só a tela. */
  demo?: boolean;
}) {
  const controller = useCalendarController();
  const { saving, run } = useSave();
  const account = useAccount();
  const inBrowser = useInBrowser();
  const [open, setOpen] = useState<EventSummary | null>(null);
  const [samples, setSamples] = useState(stored);
  const saved = demo ? samples : stored;
  const external = google.status === "connected" ? google.events : [];

  function remove(id: string) {
    if (!demo) return run(() => deleteEvent({ kind, id }));
    setSamples((list) => list.filter((item) => item.id !== id));
  }

  function move(id: string, start: Date) {
    const startsAt = start.toISOString();
    if (!demo)
      return run(
        () => moveEvent({ kind, id, startsAt }),
        () => controller.gotoDate(start),
      );
    setSamples((list) => list.map((item) => (item.id === id ? { ...item, start: startsAt } : item)));
  }

  const meetings = saved.map((item) =>
    agendaEvent(item.id, item.subject, item.person, new Date(item.start), item.phone),
  );
  const events: BoardEvent[] = [
    ...meetings.map((event) => ({ ...event, id: `e:${event.id}` })),
    ...tasks
      .filter((task) => task.due && !task.doneAt)
      .map((task) => ({ id: `t:${task.id}`, title: `Tarefa: ${task.title}`, start: task.due ?? "", allDay: true })),
    ...deadlines.map((item) => ({ id: `p:${item.id}`, title: `Prazo: ${item.title}`, start: item.due, allDay: true })),
    ...external.map((item) => ({
      id: `g:${item.id}`,
      title: `Google: ${item.title}`,
      start: item.start,
      end: item.end,
      allDay: item.allDay,
    })),
  ];

  function show(id: string) {
    const [type, key] = [id.slice(0, 1), id.slice(2)];
    if (type === "t") {
      const task = tasks.find((item) => item.id === key);
      if (task?.due) {
        setOpen({
          title: task.title,
          when: `Tarefa para ${formatDay(task.due)}`,
          link: { href: "/dashboard/tasks", label: "Abrir Tarefas" },
        });
      }
      return;
    }
    if (type === "p") {
      const item = deadlines.find((deadline) => deadline.id === key);
      if (item) {
        setOpen({
          title: item.title,
          when: `Prazo até ${formatDay(item.due)}`,
          link: { href: "/dashboard/prazos", label: "Abrir Prazos" },
        });
      }
      return;
    }
    if (type === "g") {
      const item = external.find((other) => other.id === key);
      if (item) {
        setOpen({
          title: item.title,
          when: item.allDay
            ? `Da sua Google Agenda, ${formatDay(item.start)}`
            : `Da sua Google Agenda, ${format(new Date(item.start), "EEEE, dd/MM 'às' HH:mm")}`,
          google: item.link,
        });
      }
      return;
    }
    const event = meetings.find((item) => item.id === key);
    if (!event) return;
    setOpen({
      title: event.title,
      when: format(event.start, "EEEE, dd/MM 'às' HH:mm"),
      reminder: { text: reminderText(kind, event, account?.company ?? null), phone: event.phone },
      onDelete: () => remove(event.id),
      start: event.start,
      onMove: (start) => move(event.id, start),
    });
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title="Agenda"
        description={`Compromissos e tarefas com data. ${demo ? "Nada é salvo." : "Salvo na conta da sua empresa."}`}
      >
        <NewEvent
          add={add}
          what={what}
          options={options}
          suggestions={suggestions.subjects}
          people={suggestions.people}
          saved={!demo}
          saving={saving}
          onAdd={(subject, person, start, done) => {
            const finish = () => {
              controller.gotoDate(start);
              done();
            };
            const event = { subject, person, start: start.toISOString() };
            if (!demo) return run(() => addEvent({ kind, subject, person, startsAt: event.start }), finish);
            setSamples((list) => [...list, { ...event, id: `novo-${list.length + 1}` }]);
            finish();
          }}
        />
      </PageTitle>

      <GoogleStatus google={google} />

      <CalendarBoard controller={controller} events={events} wideStartsOnMonth onEventClick={show} />

      {inBrowser && <Reminders kind={kind} events={upcoming(meetings, new Date())} />}
      <EventDetails event={open} onClose={() => setOpen(null)} />
    </div>
  );
}

const GOOGLE_STATUS = {
  disconnected: { text: "Quer ver os seus compromissos também na Google Agenda?", action: "Conectar" },
  broken: { text: "A ligação com a Google Agenda caiu.", action: "Conectar de novo" },
  failed: { text: "Não consegui ler a sua Google Agenda agora.", action: "Ver" },
  connected: { text: "Ligada à Google Agenda", action: "Ver" },
};

/** O que a pessoa precisa saber sobre a Google Agenda dela. */
function GoogleStatus({ google }: { google: AgendaFromGoogle }) {
  if (google.status === "off") return null;
  const { text, action } = GOOGLE_STATUS[google.status];

  return (
    <p className="bg-muted/50 rounded-lg border p-3 text-sm">
      {google.status === "connected" ? `${text} (${google.email}).` : text}{" "}
      <Link href={INTEGRATIONS_PATH} prefetch={false} className="underline underline-offset-4">
        {action} em Integrações
      </Link>
    </p>
  );
}
