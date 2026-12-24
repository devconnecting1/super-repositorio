"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { NativeSelect, NativeSelectOption } from "@blocos/blocks-ui/components/native-select";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { Switch } from "@blocos/blocks-ui/components/switch";
import { useId, useState, type FormEvent } from "react";

import { PageSection } from "@/registry/components/page-section/page-section";

export default function Example() {
  const id = useId();
  const [estado, setEstado] = useState<"editando" | "salvando" | "salvo">("editando");

  function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEstado("salvando");
    setTimeout(() => setEstado("salvo"), 900);
  }

  return (
    <form
      onSubmit={salvar}
      onChange={() => setEstado("editando")}
      className="w-full divide-y rounded-xl border bg-card"
    >
      <div className="p-5">
        <PageSection orientation="horizontal" title="Contato" description="Como falar com o cliente.">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor={`${id}-nome`}>Nome</FieldLabel>
              <Input id={`${id}-nome`} name="nome" defaultValue="Marina Duarte" autoComplete="name" required />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-telefone`}>WhatsApp</FieldLabel>
              <Input
                id={`${id}-telefone`}
                name="telefone"
                type="tel"
                placeholder="(21) 90000-0000"
                autoComplete="tel"
              />
            </Field>
          </FieldGroup>
        </PageSection>
      </div>
      <div className="p-5">
        <PageSection orientation="horizontal" title="Preferências" description="Como o cliente quer ser atendido.">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor={`${id}-turno`}>Melhor horário</FieldLabel>
              <NativeSelect id={`${id}-turno`} name="turno" className="w-full">
                <NativeSelectOption value="manha">Manhã</NativeSelectOption>
                <NativeSelectOption value="tarde">Tarde</NativeSelectOption>
              </NativeSelect>
            </Field>
            <Field orientation="horizontal">
              <Switch id={`${id}-avisos`} name="avisos" defaultChecked />
              <FieldLabel htmlFor={`${id}-avisos`}>Enviar lembrete de visita</FieldLabel>
            </Field>
            <FieldDescription>O lembrete sai um dia antes.</FieldDescription>
          </FieldGroup>
        </PageSection>
      </div>
      <div className="flex items-center justify-end gap-3 p-4">
        <p role="status" className="mr-auto text-sm text-muted-foreground">
          {estado === "salvo" ? "Alterações salvas nesta demonstração." : ""}
        </p>
        <Button type="reset" variant="outline">
          Desfazer
        </Button>
        <Button type="submit" disabled={estado === "salvando"}>
          {estado === "salvando" && <Spinner aria-label="Salvando" />}
          Salvar cliente
        </Button>
      </div>
    </form>
  );
}
