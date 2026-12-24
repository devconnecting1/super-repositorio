"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Progress } from "@blocos/blocks-ui/components/progress";
import { useState } from "react";

const etapas = ["Dados da empresa", "Segmento", "Primeiro cliente", "Pronto"];

export default function Example() {
  const [etapa, setEtapa] = useState(1);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex justify-between gap-3 text-sm">
        <span>{etapas[etapa - 1]}</span>
        <span className="text-muted-foreground tabular-nums">
          {etapa} de {etapas.length}
        </span>
      </div>
      <Progress value={(etapa / etapas.length) * 100} aria-label="Andamento do cadastro" />
      <Button variant="outline" onClick={() => setEtapa((atual) => (atual % etapas.length) + 1)}>
        Próxima etapa
      </Button>
    </div>
  );
}
