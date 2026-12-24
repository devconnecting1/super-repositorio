"use client";

import { Calendar } from "@blocos/blocks-ui/components/calendar";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";

export default function Example() {
  const [periodo, setPeriodo] = useState<DateRange | undefined>({
    from: new Date(2027, 2, 8),
    to: new Date(2027, 2, 12),
  });

  return (
    <div className="flex flex-col items-center gap-2">
      <Calendar
        mode="range"
        locale={ptBR}
        selected={periodo}
        onSelect={setPeriodo}
        defaultMonth={new Date(2027, 2)}
        className="rounded-lg border bg-background"
      />
      <p role="status" className="text-sm text-muted-foreground">
        {periodo?.from?.toLocaleDateString("pt-BR") ?? "Sem início"} até{" "}
        {periodo?.to?.toLocaleDateString("pt-BR") ?? "sem fim"}
      </p>
    </div>
  );
}
