import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@blocos/blocks-ui/components/trace";
import { CalendarIcon, PenLineIcon, SearchIcon } from "lucide-react";

export default function Example() {
  return (
    <Trace>
      <TraceLine>
        <TraceIcon>
          <SearchIcon />
        </TraceIcon>
        <TraceTitle>Buscou o cadastro de Marina Duarte</TraceTitle>
      </TraceLine>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <CalendarIcon />
            </TraceIcon>
            <TraceTitle>Consultou a agenda</TraceTitle>
            <TraceDescription>2 horários livres</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>Quinta às 10h e sexta às 15h.</TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceLine status="running">
        <TraceIcon>
          <PenLineIcon />
        </TraceIcon>
        <TraceTitle>Escrevendo a resposta</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
