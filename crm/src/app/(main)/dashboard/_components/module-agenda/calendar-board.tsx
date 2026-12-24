"use client";

import { useState, useSyncExternalStore } from "react";

import type { useCalendarController } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import ptBrLocale from "@fullcalendar/react/locales/pt-br";
import { ChevronLeft, ChevronRight, XIcon } from "lucide-react";

import { EventCalendarViews } from "@/components/calendar/event-calendar-views";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

const plugins = [dayGridPlugin, listPlugin];

// Nada muda depois de montado, então não há o que acompanhar.
const never = () => () => undefined;

/** Falso no servidor e na primeira pintura: os horários são os do aparelho de quem usa. */
export const useInBrowser = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

export interface BoardEvent {
  id: string;
  title: string;
  start: Date | string;
  end?: Date | string;
  allDay?: boolean;
}

/** O calendário com os botões de navegar e a troca entre 7 dias e mês. */
export function CalendarBoard({
  controller,
  events,
  wideStartsOnMonth = false,
  onEventClick,
}: {
  controller: ReturnType<typeof useCalendarController>;
  events: BoardEvent[];
  /** Em telas largas, abre no mês; no celular, sempre na lista. */
  wideStartsOnMonth?: boolean;
  onEventClick: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const inBrowser = useInBrowser();
  const startOnMonth = wideStartsOnMonth && inBrowser && window.matchMedia("(min-width: 768px)").matches;

  return (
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
          initialView={startOnMonth ? "dayGridMonth" : "list"}
          // Cresce com a lista, sem rolagem dentro da rolagem no celular.
          height="auto"
          plugins={plugins}
          popoverCloseContent={() => <XIcon className="text-muted-foreground group-hover:text-foreground size-5" />}
          events={events}
          eventClick={(info) => onEventClick(info.event.id)}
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
  );
}
