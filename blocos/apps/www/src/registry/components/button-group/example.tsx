"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from "@blocos/blocks-ui/components/button-group";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";

const periodos = ["Dia", "Semana", "Mês"];

export default function Example() {
  const [periodo, setPeriodo] = useState("Semana");

  return (
    <div className="flex flex-col items-center gap-3">
      <ButtonGroup aria-label="Período do relatório">
        {periodos.map((nome) => (
          <Button
            key={nome}
            variant={periodo === nome ? "secondary" : "outline"}
            aria-pressed={periodo === nome}
            onClick={() => setPeriodo(nome)}
          >
            {nome}
          </Button>
        ))}
      </ButtonGroup>
      <ButtonGroup aria-label="Salvar proposta">
        <Button>Salvar</Button>
        <ButtonGroupSeparator />
        <Button size="icon" aria-label="Mais opções para salvar">
          <ChevronDownIcon />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Valor da proposta">
        <ButtonGroupText>R$</ButtonGroupText>
        <Button variant="outline">249,90</Button>
      </ButtonGroup>
    </div>
  );
}
