"use client";

import { Field, FieldContent, FieldDescription, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Switch } from "@blocos/blocks-ui/components/switch";
import { useId } from "react";

const avisos = [
  { nome: "Cobrança vencendo", detalhe: "3 dias antes do vencimento.", ligado: true },
  { nome: "Visita de amanhã", detalhe: "No fim do dia anterior.", ligado: true },
  { nome: "Resumo da semana", detalhe: "Toda segunda cedo.", ligado: false },
];

export default function Example() {
  const id = useId();

  return (
    <div className="flex flex-col divide-y rounded-xl border bg-card">
      {avisos.map((aviso, indice) => (
        <Field key={aviso.nome} orientation="horizontal" className="p-4">
          <FieldContent>
            <FieldLabel id={`${id}-${indice}-nome`} htmlFor={`${id}-${indice}`}>
              {aviso.nome}
            </FieldLabel>
            <FieldDescription>{aviso.detalhe}</FieldDescription>
          </FieldContent>
          <Switch id={`${id}-${indice}`} aria-labelledby={`${id}-${indice}-nome`} defaultChecked={aviso.ligado} />
        </Field>
      ))}
    </div>
  );
}
