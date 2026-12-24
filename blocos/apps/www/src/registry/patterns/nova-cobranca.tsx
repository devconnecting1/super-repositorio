"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@blocos/blocks-ui/components/input-group";
import { useId, useState, type FormEvent } from "react";

import { DatePicker } from "@/registry/components/date-picker/date-picker";
import { RadioGroupCard } from "@/registry/components/radio-group-card/radio-group-card";

export default function Example() {
  const id = useId();
  const [dia, setDia] = useState<Date | undefined>();
  const [erros, setErros] = useState<{ valor?: string; dia?: string }>({});
  const [criada, setCriada] = useState("");

  function criar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const texto = String(new FormData(event.currentTarget).get("valor"));
    const valor = Number(texto.replace(/\./g, "").replace(",", "."));
    const novos = {
      valor: valor > 0 ? undefined : "Informe um valor maior que zero.",
      dia: dia ? undefined : "Escolha o vencimento.",
    };
    setErros(novos);
    setCriada(
      !novos.valor && !novos.dia && dia
        ? `${valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} para ${dia.toLocaleDateString("pt-BR")}`
        : "",
    );
  }

  return (
    <form noValidate onSubmit={criar} className="w-full max-w-md rounded-xl border bg-card p-5">
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(erros.valor)}>
          <FieldLabel htmlFor={`${id}-valor`}>Valor</FieldLabel>
          <InputGroup>
            <InputGroupAddon>R$</InputGroupAddon>
            <InputGroupInput
              id={`${id}-valor`}
              name="valor"
              inputMode="decimal"
              placeholder="249,90"
              aria-invalid={Boolean(erros.valor)}
            />
          </InputGroup>
          <FieldError>{erros.valor}</FieldError>
        </Field>
        <Field data-invalid={Boolean(erros.dia)}>
          <FieldLabel>Vencimento</FieldLabel>
          <DatePicker label="Vencimento" value={dia} onValueChange={setDia} />
          <FieldError>{erros.dia}</FieldError>
        </Field>
        <RadioGroupCard
          label="Forma de pagamento"
          name="forma"
          defaultValue="pix"
          options={[
            { value: "pix", title: "Pix", description: "Na hora" },
            { value: "boleto", title: "Boleto", description: "Até 2 dias" },
          ]}
        />
        <Button type="submit">Criar cobrança</Button>
        {criada && (
          <p role="status" className="text-sm">
            Cobrança de {criada} criada nesta demonstração.
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
