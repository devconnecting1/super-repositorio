"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { useId, useState, type FormEvent } from "react";

export default function Example() {
  const id = useId();
  const [erros, setErros] = useState<{ valor?: string; vencimento?: string }>({});
  const [criada, setCriada] = useState(false);

  function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dados = new FormData(event.currentTarget);
    const valor = Number(String(dados.get("valor")).replace(/\./g, "").replace(",", "."));
    const novos = {
      valor: valor > 0 ? undefined : "Informe um valor maior que zero.",
      vencimento: dados.get("vencimento") ? undefined : "Escolha o dia do vencimento.",
    };
    setErros(novos);
    setCriada(!novos.valor && !novos.vencimento);
  }

  return (
    <form noValidate onSubmit={criar} className="rounded-xl border bg-card p-5">
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(erros.valor)}>
          <FieldLabel htmlFor={`${id}-valor`}>Valor da cobrança</FieldLabel>
          <Input
            id={`${id}-valor`}
            name="valor"
            inputMode="decimal"
            placeholder="249,90"
            aria-invalid={Boolean(erros.valor)}
          />
          <FieldError>{erros.valor}</FieldError>
        </Field>
        <Field data-invalid={Boolean(erros.vencimento)}>
          <FieldLabel htmlFor={`${id}-vencimento`}>Vencimento</FieldLabel>
          <Input id={`${id}-vencimento`} name="vencimento" type="date" aria-invalid={Boolean(erros.vencimento)} />
          <FieldError>{erros.vencimento}</FieldError>
        </Field>
        <Button type="submit">Criar cobrança</Button>
        {criada && (
          <p role="status" className="text-sm">
            Cobrança criada nesta demonstração.
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
