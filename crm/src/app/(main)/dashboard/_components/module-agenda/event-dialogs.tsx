"use client";

import { type FormEvent, useState } from "react";

import Link from "next/link";

import { parseISO } from "date-fns";
import { MessageCircle, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { format } from "@/lib/date";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { whatsappLink } from "@/lib/whatsapp";

export function NewEvent({
  add,
  what,
  options,
  suggestions = [],
  people = [],
  person,
  saved,
  saving,
  onAdd,
}: {
  add: string;
  what: string;
  /** Tipos fixos; sem eles, o assunto é escrito à mão. */
  options?: string[];
  suggestions?: string[];
  people?: string[];
  /** Nome que já vem preenchido, quando se marca pela ficha da pessoa. */
  person?: string;
  saved: boolean;
  saving: boolean;
  onAdd: (subject: string, person: string, start: Date, done: () => void) => void;
}) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState({ person: false, subject: false });
  useQuickCreate(() => setOpen(true));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const missing = { person: !text("person"), subject: !text("subject") };
    setErrors(missing);
    if (missing.person || missing.subject) return;
    const day = text("date") || format(new Date(), "yyyy-MM-dd");
    onAdd(text("subject").slice(0, 80), text("person"), parseISO(`${day}T${text("time") || "09:00"}`), () =>
      setOpen(false),
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setErrors({ person: false, subject: false });
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden data-icon="inline-start" />
          {add}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{add}</DialogTitle>
          <DialogDescription>
            {saved ? "Fica salvo na conta da sua empresa." : "Aparece na agenda até você sair da tela. Nada é salvo."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={errors.person}>
              <FieldLabel htmlFor="event-person">Nome</FieldLabel>
              <Input
                id="event-person"
                name="person"
                autoComplete="off"
                list="event-people"
                maxLength={120}
                defaultValue={person}
                aria-invalid={errors.person}
              />
              <datalist id="event-people">
                {people.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {errors.person && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5" data-invalid={errors.subject}>
              <FieldLabel htmlFor="event-subject">{what}</FieldLabel>
              {options ? (
                <NativeSelect id="event-subject" name="subject" defaultValue={options[0]}>
                  {options.map((option) => (
                    <NativeSelectOption key={option} value={option}>
                      {option}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              ) : (
                <>
                  <Input
                    id="event-subject"
                    name="subject"
                    autoComplete="off"
                    list="event-subjects"
                    maxLength={80}
                    aria-invalid={errors.subject}
                  />
                  <datalist id="event-subjects">
                    {suggestions.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </>
              )}
              {errors.subject && <FieldError>Preencha este campo.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-date">Dia</FieldLabel>
              <Input id="event-date" name="date" type="date" defaultValue={format(new Date(), "yyyy-MM-dd")} />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="event-time">Hora</FieldLabel>
              <Input id="event-time" name="time" type="time" defaultValue="09:00" />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface EventSummary {
  title: string;
  when: string;
  /** Para onde ir quando o item é de outra tela, como uma tarefa. */
  link?: { href: string; label: string };
  /** Texto pronto para o WhatsApp da pessoa, quando é um compromisso. */
  reminder?: { text: string; phone?: string };
  onDelete?: () => void;
}

/** O que aparece ao tocar num compromisso da agenda. */
export function EventDetails({ event, onClose }: { event: EventSummary | null; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const guard = useWhatsAppGuard();

  return (
    <Dialog
      open={event !== null}
      onOpenChange={(open) => {
        if (open) return;
        setConfirming(false);
        onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{event?.title}</DialogTitle>
          <DialogDescription>{event?.when}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          {event?.link && (
            <Button asChild variant="outline">
              <Link href={event.link.href} prefetch={false}>
                {event.link.label}
              </Link>
            </Button>
          )}
          {event?.onDelete && (
            <Button
              variant={confirming ? "destructive" : "outline"}
              onClick={() => {
                if (!confirming) return setConfirming(true);
                setConfirming(false);
                event.onDelete?.();
                onClose();
              }}
            >
              <Trash2 aria-hidden data-icon="inline-start" />
              {confirming ? "Confirmar exclusão" : "Excluir"}
            </Button>
          )}
          {event?.reminder && (
            <Button asChild variant="outline">
              <a
                href={whatsappLink(event.reminder.text, event.reminder.phone)}
                target="_blank"
                rel="noreferrer"
                onClick={guard}
              >
                <MessageCircle aria-hidden data-icon="inline-start" />
                Lembrar no WhatsApp
              </a>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
