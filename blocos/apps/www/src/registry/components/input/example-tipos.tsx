"use client";

import { Field, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { useId } from "react";

const campos = [
  { nome: "Telefone", tipo: "tel", modo: "tel", exemplo: "(21) 90000-0000" },
  { nome: "Valor", tipo: "text", modo: "decimal", exemplo: "249,90" },
  { nome: "Data da visita", tipo: "date", modo: undefined, exemplo: "" },
  { nome: "Anexo", tipo: "file", modo: undefined, exemplo: "" },
] as const;

export default function Example() {
  const id = useId();

  return (
    <FieldGroup className="gap-4">
      {campos.map((campo) => (
        <Field key={campo.nome}>
          <FieldLabel htmlFor={`${id}-${campo.nome}`}>{campo.nome}</FieldLabel>
          <Input id={`${id}-${campo.nome}`} type={campo.tipo} inputMode={campo.modo} placeholder={campo.exemplo} />
        </Field>
      ))}
    </FieldGroup>
  );
}
