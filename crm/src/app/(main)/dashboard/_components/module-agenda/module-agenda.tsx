"use client";

import { type FormEvent, useMemo, useState, useSyncExternalStore } from "react";

import { useCalendarController } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import ptBrLocale from "@fullcalendar/react/locales/pt-br";
import { parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, MessageCircle, Plus, XIcon } from "lucide-react";

import { EventCalendarViews } from "@/components/calendar/event-calendar-views";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useAccount } from "@/lib/account-context.client";
import { format } from "@/lib/date";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { whatsappLink } from "@/lib/whatsapp";
import { addEvent } from "@/server/data-actions";

import { ModuleHeader } from "../module-header";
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

const plugins = [dayGridPlugin, listPlugin];

// Nada muda depois de montado, então não há o que acompanhar.
const never = () => () => undefined;

/** Falso no servidor e na primeira pintura: os horários são os do aparelho de quem usa. */
const useInBrowser = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** A agenda do painel, só com os compromissos de um módulo. */
export function ModuleAgenda({ kind, saved }: { kind: AgendaKind; saved: SavedEvent[] | null }) {
  const config = AGENDAS[kind];
  const controller = useCalendarController();
  const [samples, setSamples] = useState<AgendaEvent[]>(() => sampleEvents(kind));
  const stored = useMemo(
    () => saved?.map((item) => agendaEvent(item.id, item.subject, item.person, new Date(item.start), item.phone)),
    [saved],
  );
  const events = stored ?? samples;
  const { saving, run } = useSave();
  const [title, setTitle] = useState("");
  const inBrowser = useInBrowser();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title={config.title}
        description={`${config.description} ${saved ? "Salvo na conta da sua empresa." : "Nada é salvo."}`}
        chooseSegment={false}
      >
        <NewEvent
          kind={kind}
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

      <div className="flex flex-col overflow-hidden rounded-md border">
        <div className="bg-sidebar text-sidebar-foreground flex flex-wrap items-center justify-between gap-2 border-b p-3">
          <div className="text-sm font-medium first-letter:uppercase">{title}</div>
          <div className="flex flex-wrap items-center gap-2">
            <ButtonGroup>
              <Button size="icon" variant="outline" aria-label="Anterior" onClick={() => controller.prev()}>
                <ChevronLeft />
              </Button>
              <Button variant="outline" onClick={() => controller.today()}>
                Hoje
              </Button>
              <Button size="icon" variant="outline" aria-label="Próximo" onClick={() => controller.next()}>
                <ChevronRight />
              </Button>
            </ButtonGroup>
            <NativeSelect
              aria-label="Visão"
              value={controller.view?.type ?? "list"}
              onChange={(event) => controller.changeView(event.target.value)}
            >
              <NativeSelectOption value="list">7 dias</NativeSelectOption>
              <NativeSelectOption value="dayGridMonth">Mês</NativeSelectOption>
            </NativeSelect>
          </div>
        </div>

        {inBrowser && (
          <EventCalendarViews
            controller={controller}
            locale={ptBrLocale}
            initialView="list"
            // Cresce com a lista, sem rolagem dentro da rolagem no celular.
            height="auto"
            plugins={plugins}
            popoverCloseContent={() => <XIcon className="text-muted-foreground group-hover:text-foreground size-5" />}
            events={events}
            views={{
              list: {
                duration: { days: 7 },
                // No celular, o horário ocupa pouco e o nome pode quebrar linha.
                listItemEventTimeClass: "-order-1 w-28 shrink-0 px-3 py-2 text-sm whitespace-nowrap",
                listItemEventTitleClass: "min-w-0 grow px-2 py-2 text-sm",
              },
            }}
            datesSet={(info) => setTitle(info.view.title)}
          />
        )}
      </div>

      {inBrowser && <Reminders kind={kind} events={upcoming(events, new Date())} />}
    </div>
  );
}

function Reminders({ kind, events }: { kind: AgendaKind; events: AgendaEvent[] }) {
  const account = useAccount();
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

function NewEvent({
  kind,
  saved,
  saving,
  onAdd,
}: {
  kind: AgendaKind;
  saved: boolean;
  saving: boolean;
  onAdd: (subject: string, person: string, start: Date, done: () => void) => void;
}) {
  const config = AGENDAS[kind];
  const [open, setOpen] = useState(false);
  const [nameError, setNameError] = useState(false);
  useQuickCreate(() => setOpen(true));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("person")) {
      setNameError(true);
      return;
    }
    const day = text("date") || format(new Date(), "yyyy-MM-dd");
    onAdd(text("subject"), text("person"), parseISO(`${day}T${text("time") || "09:00"}`), () => setOpen(false));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setNameError(false);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden data-icon="inline-start" />
          {config.add}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{config.add}</DialogTitle>
          <DialogDescription>
            {saved ? "Fica salvo na conta da sua empresa." : "Aparece na agenda até você sair da tela. Nada é salvo."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={nameError}>
              <FieldLabel htmlFor="event-person">Nome</FieldLabel>
              <Input id="event-person" name="person" autoComplete="off" aria-invalid={nameError} />
              {nameError && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-subject">{config.what}</FieldLabel>
              <NativeSelect id="event-subject" name="subject" defaultValue={config.subjects[0]}>
                {config.subjects.map((subject) => (
                  <NativeSelectOption key={subject} value={subject}>
                    {subject}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-date">Dia</FieldLabel>
              <Input id="event-date" name="date" type="date" defaultValue={format(new Date(), "yyyy-MM-dd")} />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-time">Hora</FieldLabel>
              <Input id="event-time" name="time" type="time" defaultValue="09:00" />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
