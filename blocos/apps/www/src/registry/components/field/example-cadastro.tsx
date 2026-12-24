"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { Textarea } from "@blocos/blocks-ui/components/textarea";
import { useId, useState, type FormEvent } from "react";

export default function Example() {
  const id = useId();
  const [salvo, setSalvo] = useState("");

  function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSalvo(String(new FormData(event.currentTarget).get("nome")));
  }

  return (
    <form onSubmit={salvar} className="rounded-xl border bg-card p-5">
      <FieldSet>
        <FieldLegend>Novo cliente</FieldLegend>
        <FieldDescription>Só o nome é obrigatório.</FieldDescription>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor={`${id}-nome`}>Nome</FieldLabel>
            <Input id={`${id}-nome`} name="nome" autoComplete="name" required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${id}-telefone`}>WhatsApp</FieldLabel>
              <Input id={`${id}-telefone`} name="telefone" type="tel" autoComplete="tel" />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-email`}>E-mail</FieldLabel>
              <Input id={`${id}-email`} name="email" type="email" autoComplete="email" />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor={`${id}-obs`}>Observações</FieldLabel>
            <Textarea id={`${id}-obs`} name="obs" />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Salvar cliente</Button>
            {salvo && (
              <p role="status" className="text-sm">
                {salvo} foi salvo nesta demonstração.
              </p>
            )}
          </div>
        </FieldGroup>
      </FieldSet>
    </form>
  );
}
