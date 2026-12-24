"use client";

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
import { CircleAlertIcon, SearchIcon, SendIcon } from "lucide-react";

export default function Example() {
  return (
    <Trace>
      <TraceLine>
        <TraceIcon>
          <SearchIcon />
        </TraceIcon>
        <TraceTitle>Achou a cobrança 1043</TraceTitle>
        <TraceDescription>0,4 s</TraceDescription>
      </TraceLine>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine status="error">
            <TraceIcon>
              <CircleAlertIcon />
            </TraceIcon>
            <TraceTitle>O envio pelo WhatsApp falhou</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>O número do cliente está incompleto.</TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceLine status="pending">
        <TraceIcon>
          <SendIcon />
        </TraceIcon>
        <TraceTitle>Enviar depois que o número for corrigido</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
