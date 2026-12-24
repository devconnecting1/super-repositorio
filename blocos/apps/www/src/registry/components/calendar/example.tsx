"use client";

import { Calendar } from "@blocos/blocks-ui/components/calendar";
import { useState } from "react";
import { ptBR } from "react-day-picker/locale";

export default function Example() {
  const [dia, setDia] = useState<Date | undefined>(new Date(2027, 2, 12));
  return (
    <div className="flex justify-center">
      <Calendar
        mode="single"
        locale={ptBR}
        selected={dia}
        onSelect={setDia}
        defaultMonth={new Date(2027, 2)}
        className="rounded-lg border bg-background"
      />
    </div>
  );
}
