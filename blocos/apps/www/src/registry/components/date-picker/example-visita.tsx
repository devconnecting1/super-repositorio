"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { useState } from "react";
import { DatePicker } from "./date-picker";

export default function Example() {
  const [dia, setDia] = useState<Date | undefined>();

  return (
    <div className="flex flex-col items-center gap-3">
      <DatePicker label="Dia da visita" value={dia} onValueChange={setDia} />
      <Button disabled={!dia}>Marcar visita</Button>
      <p role="status" className="text-sm text-muted-foreground">
        {dia ? `Visita em ${dia.toLocaleDateString("pt-BR")}` : "Escolha o dia para liberar o botão."}
      </p>
    </div>
  );
}
