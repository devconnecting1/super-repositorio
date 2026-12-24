"use client";

import { useState } from "react";

import { useCalendarController } from "@fullcalendar/react";

import { useAccount } from "@/lib/account-context.client";
import { formatDay } from "@/lib/brazil-date";
import { format } from "@/lib/date";
import { useSave } from "@/lib/use-save.client";
import { addEvent, deleteEvent } from "@/server/data-actions";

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

  function remove(id: string) {
    if (!demo) return run(() => deleteEvent({ kind, id }));
    setSamples((list) => list.filter((item) => item.id !== id));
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
    const event = meetings.find((item) => item.id === key);
    if (!event) return;
    setOpen({
      title: event.title,
      when: format(event.start, "EEEE, dd/MM 'às' HH:mm"),
      reminder: { text: reminderText(kind, event, account?.company ?? null), phone: event.phone },
      onDelete: () => remove(event.id),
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

      <CalendarBoard controller={controller} events={events} wideStartsOnMonth onEventClick={show} />

      {inBrowser && <Reminders kind={kind} events={upcoming(meetings, new Date())} />}
      <EventDetails event={open} onClose={() => setOpen(null)} />
    </div>
  );
}
