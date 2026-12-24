"use client";

import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { useId } from "react";

export default function Example() {
  const id = useId();

  return (
    <FieldGroup className="gap-4">
      <Field>
        <FieldLabel htmlFor={`${id}-empresa`}>Nome da empresa</FieldLabel>
        <Input id={`${id}-empresa`} placeholder="Estúdio Ipê" />
        <FieldDescription>Aparece nas cobranças enviadas aos clientes.</FieldDescription>
      </Field>
      <Field data-invalid="true">
        <FieldLabel htmlFor={`${id}-email`}>E-mail</FieldLabel>
        <Input
          id={`${id}-email`}
          type="email"
          defaultValue="marina@exemplo"
          aria-invalid
          aria-describedby={`${id}-erro`}
        />
        <FieldError id={`${id}-erro`}>Falta o final do endereço, como .com.br.</FieldError>
      </Field>
      <Field data-disabled="true">
        <FieldLabel htmlFor={`${id}-plano`}>Plano</FieldLabel>
        <Input id={`${id}-plano`} disabled defaultValue="Para 1 pessoa" />
      </Field>
    </FieldGroup>
  );
}
