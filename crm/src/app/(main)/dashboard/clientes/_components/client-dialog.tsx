"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Segment } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { stepSuggestions } from "@/lib/follow-up";
import type { TeamMember } from "@/lib/team";

import { type Client, DETAILS } from "./data";

export interface ClientValues {
  name: string;
  phone: string;
  detail: string;
  stage: string;
  origin: string;
  /** Ausente quando a empresa é de uma pessoa só. null é sem responsável. */
  responsibleId?: string | null;
  /** Só no cadastro novo. */
  nextStep?: string;
  nextDue?: string;
}

export function ClientDialog({
  open,
  onOpenChange,
  title,
  client,
  segment,
  team,
  saved,
  saving,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Presente quando é uma edição. */
  client?: Client;
  segment: Segment;
  team: TeamMember[];
  saved: boolean;
  saving: boolean;
  onSubmit: (client: ClientValues) => void;
}) {
  const [nameError, setNameError] = useState(false);
  const account = useAccount();
  // Quem cadastra começa como responsável. Numa edição, vale quem já está.
  const responsible = client ? (client.responsibleId ?? "") : (account?.userId ?? "");
  const submitLabel = client ? "Salvar" : "Adicionar";
  // Etapa e origem antigas, de outro segmento, continuam como opção para não sumirem ao salvar.
  const stages = withCurrent(segment.stages, client?.stage);
  const origins = withCurrent(
    segment.channels.map((channel) => channel.name),
    client?.origin,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    if (!value("name")) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onSubmit({
      name: value("name"),
      phone: value("phone"),
      detail: value("detail"),
      stage: value("stage"),
      origin: value("origin"),
      responsibleId: team.length > 1 ? value("responsibleId") || null : undefined,
      nextStep: value("nextStep") || undefined,
      // Prazo sem passo não diz nada.
      nextDue: (value("nextStep") && value("nextDue")) || undefined,
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setNameError(false);
        onOpenChange(value);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {saved ? "Fica salvo na conta da sua empresa." : "Fica na lista até você sair da tela. Nada é salvo."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={nameError}>
              <FieldLabel htmlFor="client-name">Nome</FieldLabel>
              <Input
                id="client-name"
                name="name"
                autoComplete="off"
                defaultValue={client?.name}
                aria-invalid={nameError}
              />
              {nameError && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-phone">WhatsApp</FieldLabel>
              <Input
                id="client-phone"
                name="phone"
                type="tel"
                autoComplete="off"
                placeholder="(00) 00000-0000"
                defaultValue={client?.phone}
              />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-detail">{DETAILS[segment.id].label}</FieldLabel>
              <Input id="client-detail" name="detail" autoComplete="off" defaultValue={client?.detail} />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-stage">Etapa</FieldLabel>
              <NativeSelect id="client-stage" name="stage" defaultValue={client?.stage ?? stages[0]}>
                {stages.map((item) => (
                  <NativeSelectOption key={item} value={item}>
                    {item}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="client-origin">Origem</FieldLabel>
              <NativeSelect id="client-origin" name="origin" defaultValue={client?.origin ?? origins[0]}>
                {origins.map((item) => (
                  <NativeSelectOption key={item} value={item}>
                    {item || "Não informada"}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            {team.length > 1 && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="client-responsible">Responsável</FieldLabel>
                <NativeSelect id="client-responsible" name="responsibleId" defaultValue={responsible}>
                  <NativeSelectOption value="">Sem responsável</NativeSelectOption>
                  {team.map((member) => (
                    <NativeSelectOption key={member.id} value={member.id}>
                      {member.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            )}
            {!client && (
              <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="client-next">Próximo passo (opcional)</FieldLabel>
                  <Input
                    id="client-next"
                    name="nextStep"
                    autoComplete="off"
                    maxLength={160}
                    list="client-next-steps"
                    placeholder="Ligar"
                  />
                  <datalist id="client-next-steps">
                    {stepSuggestions(segment.id).map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </Field>
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="client-next-due">Para quando</FieldLabel>
                  <Input id="client-next-due" name="nextDue" type="date" />
                </Field>
              </div>
            )}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function withCurrent(options: string[], current: string | undefined) {
  return current === undefined || options.includes(current) ? options : [...options, current];
}
