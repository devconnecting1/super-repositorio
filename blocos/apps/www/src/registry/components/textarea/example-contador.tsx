"use client";

import { Field, FieldDescription, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Textarea } from "@blocos/blocks-ui/components/textarea";
import { useId, useState } from "react";

export default function Example() {
  const id = useId();
  const [texto, setTexto] = useState("Oi, Marina! Sua visita está confirmada para quinta.");

  return (
    <Field>
      <FieldLabel htmlFor={id}>Mensagem de confirmação</FieldLabel>
      <Textarea id={id} maxLength={160} value={texto} onChange={(event) => setTexto(event.target.value)} />
      <FieldDescription className="tabular-nums">{texto.length} de 160 caracteres</FieldDescription>
    </Field>
  );
}
