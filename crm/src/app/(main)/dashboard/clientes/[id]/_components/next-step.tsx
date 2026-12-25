"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import { CalendarDays, MessageCircle, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SegmentId } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { brazilClock, formatWhen, todayInBrazil } from "@/lib/brazil-date";
import { stepSuggestions } from "@/lib/follow-up";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { firstName, whatsappLink } from "@/lib/whatsapp";

import { agendaEvent, reminderText } from "../../../_components/module-agenda/data";
import { NewEvent } from "../../../_components/module-agenda/event-dialogs";
import { RowActions } from "../../../_components/row-actions";
import type { Task } from "../../../tasks/_components/company-data";
import type { Client } from "../../_components/data";
import { dueLabel } from "../../_components/follow-up-badge";
import { eventTitle, type PersonEvent } from "./data";
import type { Agenda } from "./ficha";

/** O que está marcado com a pessoa e o formulário para marcar o próximo passo. */
export function NextStepCard({
  person,
  segmentId,
  agenda,
  tasks,
  events,
  sharedName,
  askNext,
  demo,
  saving,
  onAdd,
  onComplete,
  onRemove,
  onSchedule,
}: {
  person: Client;
  segmentId: SegmentId;
  agenda: Agenda;
  /** Só as tarefas que faltam. */
  tasks: Task[];
  /** Só os compromissos que ainda vão acontecer. */
  events: PersonEvent[];
  sharedName: boolean;
  /** O último passo acabou de ser concluído. */
  askNext: boolean;
  demo: boolean;
  saving: boolean;
  onAdd: (title: string, due: string | undefined, done: () => void) => void;
  onComplete: (task: Task) => void;
  onRemove: (task: Task) => void;
  onSchedule: (subject: string, person: string, start: Date, done: () => void) => void;
}) {
  const account = useAccount();
  const guard = useWhatsAppGuard();
  const today = todayInBrazil();
  const nothing = tasks.length === 0 && events.length === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Próximo passo</CardTitle>
        <CardAction>
          <NewEvent
            add={agenda.add}
            what={agenda.what}
            options={agenda.options}
            suggestions={agenda.subjects}
            people={[person.name]}
            person={person.name}
            saved={!demo}
            saving={saving}
            onAdd={onSchedule}
          />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!nothing && (
          <ul className="divide-y">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center gap-3 py-2 first:pt-0">
                <Checkbox
                  checked={false}
                  disabled={saving}
                  aria-label={`Concluir ${task.title}`}
                  onCheckedChange={(checked) => checked === true && onComplete(task)}
                />
                <p className="min-w-0 flex-1 text-sm break-words">{task.title}</p>
                {task.due && (
                  <Badge variant={task.due < today ? "destructive" : "secondary"}>
                    {task.due < today ? "Atrasado · " : ""}
                    {dueLabel(task.due)}
                  </Badge>
                )}
                <RowActions label={task.title} disabled={saving} onDelete={() => onRemove(task)} />
              </li>
            ))}
            {events.map((event) => {
              const reminder = reminderText(
                event.agenda,
                agendaEvent(event.id, event.subject, event.person, brazilClock(event.start)),
                account?.company ?? null,
              );
              return (
                <li key={event.id} className="flex flex-wrap items-center gap-3 py-2 first:pt-0">
                  <CalendarDays aria-hidden className="text-muted-foreground size-4 shrink-0" />
                  {/* No celular o botão desce, em vez de espremer o nome do imóvel. */}
                  <div className="min-w-0 grow basis-48">
                    <p className="text-sm break-words">{eventTitle(event)}</p>
                    <p className="text-muted-foreground text-xs">{formatWhen(event.start)}</p>
                  </div>
                  <Button asChild size="xs" variant="outline">
                    <a href={whatsappLink(reminder, person.phone)} target="_blank" rel="noreferrer" onClick={guard}>
                      <MessageCircle aria-hidden data-icon="inline-start" />
                      Lembrar no WhatsApp
                    </a>
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {(nothing || askNext) && (
          <p className="text-sm font-medium" role="status">
            {askNext ? "Feito. " : `Nada marcado com ${firstName(person.name)}. `}Qual é o próximo passo?
          </p>
        )}

        <NewStep segmentId={segmentId} focus={askNext} saving={saving} onAdd={onAdd} />

        {sharedName && (
          <p className="text-muted-foreground text-xs">
            Há outro cadastro com o nome {person.name}. Os compromissos são guardados só pelo nome, por isso não
            aparecem aqui.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function NewStep({
  segmentId,
  focus,
  saving,
  onAdd,
}: {
  segmentId: SegmentId;
  focus: boolean;
  saving: boolean;
  onAdd: (title: string, due: string | undefined, done: () => void) => void;
}) {
  const [error, setError] = useState(false);
  const title = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focus) title.current?.focus();
  }, [focus]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = String(data.get("title") ?? "").trim();
    if (!text) {
      setError(true);
      return;
    }
    setError(false);
    onAdd(text, String(data.get("due") ?? "") || undefined, () => form.reset());
  }

  return (
    <form noValidate onSubmit={submit}>
      <FieldGroup className="gap-3 sm:flex-row sm:items-end">
        <Field className="gap-1.5 sm:flex-1" data-invalid={error}>
          <FieldLabel htmlFor="step-title">Novo passo</FieldLabel>
          <Input
            ref={title}
            id="step-title"
            name="title"
            maxLength={160}
            autoComplete="off"
            list="step-suggestions"
            placeholder="Ligar"
            aria-invalid={error}
          />
          <datalist id="step-suggestions">
            {stepSuggestions(segmentId).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {error && <FieldError>Escreva o próximo passo.</FieldError>}
        </Field>
        <Field className="gap-1.5 sm:w-44">
          <FieldLabel htmlFor="step-due">Para quando</FieldLabel>
          <Input id="step-due" name="due" type="date" />
        </Field>
        <Button type="submit" className="self-start sm:self-end" disabled={saving}>
          <Plus aria-hidden data-icon="inline-start" />
          Marcar
        </Button>
      </FieldGroup>
    </form>
  );
}
