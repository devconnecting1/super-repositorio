"use client";

import { type FormEvent, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { APP_CONFIG } from "@/config/app-config";

export interface Contact {
  id: number;
  name: string;
  phone: string;
  status: string;
}

export function FirstSteps({
  contactNoun,
  statuses,
  saving,
  contacts,
  teamSize,
  onAddContact,
}: {
  contactNoun: string;
  /** Situações do contato: as etapas do segmento. */
  statuses: readonly string[];
  saving: boolean;
  contacts: Contact[];
  teamSize: string | null;
  onAddContact: (contact: Omit<Contact, "id">, done: () => void) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState(statuses[0]);
  const [nameError, setNameError] = useState(false);

  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onAddContact({ name: name.trim(), phone: phone.trim(), status }, () => {
      setName("");
      setPhone("");
      setStatus(statuses[0]);
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <form noValidate onSubmit={addContact}>
        <FieldSet>
          <FieldLegend variant="label">Cadastre o primeiro {contactNoun}</FieldLegend>
          <FieldGroup className="gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field className="gap-1.5" data-invalid={nameError}>
                <FieldLabel htmlFor="contact-name">Nome</FieldLabel>
                <Input
                  id="contact-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Camila Rocha"
                  autoComplete="off"
                  aria-invalid={nameError}
                />
                {nameError && <FieldError>Digite o nome.</FieldError>}
              </Field>
              <Field className="gap-1.5">
                <FieldLabel htmlFor="contact-phone">WhatsApp</FieldLabel>
                <Input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="(00) 00000-0000"
                  autoComplete="off"
                />
              </Field>
            </div>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="contact-status">Situação</FieldLabel>
              <NativeSelect id="contact-status" value={status} onChange={(event) => setStatus(event.target.value)}>
                {statuses.map((item) => (
                  <NativeSelectOption key={item} value={item}>
                    {item}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Button type="submit" variant="outline" className="self-start" disabled={saving}>
              Adicionar
            </Button>
          </FieldGroup>
        </FieldSet>
        {contacts.length > 0 && (
          <ul aria-live="polite" className="mt-3 divide-y rounded-lg border">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{contact.name}</p>
                  {contact.phone && <p className="text-muted-foreground truncate text-xs">{contact.phone}</p>}
                </div>
                <Badge variant="secondary">{contact.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </form>

      {teamSize === "mais-de-20" && (
        <p className="bg-muted/50 rounded-lg border p-3 text-sm">
          Com mais de 20 pessoas, vale fazer uma implantação acompanhada.{" "}
          <a
            href={APP_CONFIG.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="font-medium underline underline-offset-4"
          >
            Fale pelo WhatsApp
          </a>
          .
        </p>
      )}

      <p className="text-muted-foreground text-xs">O que você adicionar aqui já fica salvo na conta da empresa.</p>
    </div>
  );
}
