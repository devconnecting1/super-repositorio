"use client";

import { type FormEvent, useState } from "react";

import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { APP_CONFIG } from "@/config/app-config";
import { CONTACT_STATUSES, type ContactStatus } from "@/data/segments";

export interface Contact {
  id: number;
  name: string;
  phone: string;
  status: ContactStatus;
}

export function FirstSteps({
  contactNoun,
  contacts,
  invites,
  teamSize,
  onAddContact,
  onAddInvite,
}: {
  contactNoun: string;
  contacts: Contact[];
  invites: string[];
  teamSize: string | null;
  onAddContact: (contact: Omit<Contact, "id">) => void;
  onAddInvite: (email: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<ContactStatus>("Novo");
  const [email, setEmail] = useState("");
  const [nameError, setNameError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const showInvite = teamSize !== "so-eu";

  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    onAddContact({ name: name.trim(), phone: phone.trim(), status });
    setName("");
    setPhone("");
    setStatus("Novo");
    setNameError(false);
  }

  function addInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = z.email().safeParse(email.trim());
    if (!parsed.success) {
      setEmailError(true);
      return;
    }
    if (!invites.includes(parsed.data)) onAddInvite(parsed.data);
    setEmail("");
    setEmailError(false);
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
              <NativeSelect
                id="contact-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as ContactStatus)}
              >
                {CONTACT_STATUSES.map((item) => (
                  <NativeSelectOption key={item} value={item}>
                    {item}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Button type="submit" variant="outline" className="self-start">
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

      {showInvite && (
        <form noValidate onSubmit={addInvite}>
          <FieldSet>
            <FieldLegend variant="label">Chame a equipe</FieldLegend>
            <Field className="gap-1.5" data-invalid={emailError}>
              <FieldLabel htmlFor="invite-email">E-mail de quem vai usar com você</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="colega@empresa.example"
                  autoComplete="off"
                  aria-invalid={emailError}
                />
                <Button type="submit" variant="outline">
                  Convidar
                </Button>
              </div>
              {emailError && <FieldError>Digite um e-mail válido.</FieldError>}
            </Field>
          </FieldSet>
          {invites.length > 0 && (
            <ul aria-live="polite" className="mt-3 flex flex-wrap gap-1.5">
              {invites.map((invite) => (
                <li key={invite}>
                  <Badge variant="secondary">{invite}</Badge>
                </li>
              ))}
            </ul>
          )}
        </form>
      )}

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

      <p className="text-muted-foreground text-xs">
        Isto é uma demonstração: nada é salvo{showInvite && " e nenhum convite é enviado"}.
      </p>
    </div>
  );
}
