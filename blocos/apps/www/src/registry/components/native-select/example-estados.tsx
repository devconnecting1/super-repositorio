"use client";

import { Field, FieldError, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { NativeSelect, NativeSelectOption } from "@blocos/blocks-ui/components/native-select";
import { useId } from "react";

export default function Example() {
  const id = useId();

  return (
    <FieldGroup className="gap-4">
      <Field data-invalid="true">
        <FieldLabel htmlFor={`${id}-ramo`}>Segmento da empresa</FieldLabel>
        <NativeSelect id={`${id}-ramo`} className="w-full" aria-invalid aria-describedby={`${id}-erro`} defaultValue="">
          <NativeSelectOption value="">Escolha um segmento</NativeSelectOption>
          <NativeSelectOption value="imobiliaria">Imobiliária</NativeSelectOption>
          <NativeSelectOption value="clinica">Clínica</NativeSelectOption>
        </NativeSelect>
        <FieldError id={`${id}-erro`}>Escolha o segmento para continuar.</FieldError>
      </Field>
      <Field data-disabled="true">
        <FieldLabel htmlFor={`${id}-moeda`}>Moeda</FieldLabel>
        <NativeSelect id={`${id}-moeda`} className="w-full" disabled>
          <NativeSelectOption value="brl">Real (R$)</NativeSelectOption>
        </NativeSelect>
      </Field>
    </FieldGroup>
  );
}
