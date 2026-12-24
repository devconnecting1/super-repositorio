"use client";

import { useMemo, useState } from "react";

import { useCalendarController } from "@fullcalendar/react";
import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account-context.client";
import { format } from "@/lib/date";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { useSave } from "@/lib/use-save.client";
import { whatsappLink } from "@/lib/whatsapp";
import { addEvent, deleteEvent, moveEvent } from "@/server/data-actions";

import { ModuleHeader } from "../module-header";
import { CalendarBoard, useInBrowser } from "./calendar-board";
import {
  AGENDAS,
  type AgendaEvent,
  type AgendaKind,
  agendaEvent,
  reminderText,
  type SavedEvent,
  sampleEvents,
  upcoming,
} from "./data";
import { EventDetails, type EventSummary, NewEvent } from "./event-dialogs";

/** A agenda do painel, só com os compromissos de um módulo. */
export function ModuleAgenda({
  kind,
  saved,
  suggestions,
}: {
  kind: AgendaKind;
  saved: SavedEvent[] | null;
  /** Imóveis e pessoas já cadastrados, para escolher sem digitar de novo. */
  suggestions?: { subjects?: string[]; people?: string[] };
}) {
  const config = AGENDAS[kind];
  const controller = useCalendarController();
  const [samples, setSamples] = useState<AgendaEvent[]>(() => sampleEvents(kind));
  const stored = useMemo(
    () => saved?.map((item) => agendaEvent(item.id, item.subject, item.person, new Date(item.start), item.phone)),
    [saved],
  );
  const events = stored ?? samples;
  const { saving, run } = useSave();
  const [open, setOpen] = useState<EventSummary | null>(null);
  const inBrowser = useInBrowser();
  const account = useAccount();

  function show(id: string) {
    const event = events.find((item) => item.id === id);
    if (!event) return;
    setOpen({
      title: event.title,
      when: format(event.start, "EEEE, dd/MM 'às' HH:mm"),
      reminder: { text: reminderText(kind, event, account?.company ?? null), phone: event.phone },
      onDelete: saved ? () => run(() => deleteEvent({ kind, id })) : undefined,
      start: event.start,
      onMove: saved
        ? (start) =>
            run(
              () => moveEvent({ kind, id, startsAt: start.toISOString() }),
              () => controller.gotoDate(start),
            )
        : undefined,
    });
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title={config.title}
        description={`${config.description} ${saved ? "Salvo na conta da sua empresa." : "Nada é salvo."}`}
        chooseSegment={false}
      >
        <NewEvent
          add={config.add}
          what={config.what}
          // Visitas escolhem um imóvel cadastrado; atendimentos, um tipo.
          options={kind === "visitas" ? undefined : config.subjects}
          suggestions={suggestions?.subjects}
          people={suggestions?.people}
          saved={saved !== null}
          saving={saving}
          onAdd={(subject, person, start, done) => {
            const finish = () => {
              controller.gotoDate(start);
              done();
            };
            if (saved) return run(() => addEvent({ kind, subject, person, startsAt: start.toISOString() }), finish);
            setSamples((list) => [...list, agendaEvent(String(list.length + 1), subject, person, start)]);
            finish();
          }}
        />
      </ModuleHeader>

      <CalendarBoard controller={controller} events={events} onEventClick={show} />

      {inBrowser && <Reminders kind={kind} events={upcoming(events, new Date())} />}
      <EventDetails event={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export function Reminders({ kind, events }: { kind: AgendaKind; events: AgendaEvent[] }) {
  const account = useAccount();
  const guard = useWhatsAppGuard();
  if (events.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">Lembretes dos próximos 7 dias</h2>
      <ul className="bg-card divide-y rounded-lg border">
        {events.map((event) => (
          <li
            key={event.id}
            className="flex flex-col items-start gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{event.person}</p>
              <p className="text-muted-foreground truncate text-xs">
                {format(event.start, "EEE, dd/MM 'às' HH:mm")} · {event.subject}
              </p>
            </div>
            <Button asChild size="xs" variant="outline">
              <a
                href={whatsappLink(reminderText(kind, event, account?.company ?? null), event.phone)}
                target="_blank"
                rel="noreferrer"
                onClick={guard}
              >
                <MessageCircle aria-hidden data-icon="inline-start" />
                Lembrar no WhatsApp
              </a>
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-xs">A mensagem abre pronta no seu WhatsApp. É você quem envia.</p>
    </section>
  );
}
