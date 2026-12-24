"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { brazilDay, formatDay, sinceLabel, todayInBrazil } from "@/lib/brazil-date";
import { NOTE_KINDS, type NoteKind } from "@/lib/follow-up";

import { RowActions } from "../../../_components/row-actions";
import { eventTitle, type FichaData, type Note } from "./data";

interface Entry {
  id: string;
  /** "2026-01-31", o dia em que aconteceu. */
  day: string;
  /** Desempata os do mesmo dia. */
  stamp: string;
  title: string;
  body?: string;
  note?: Note;
}

/** Contatos, anotações, compromissos passados e passos concluídos, do mais novo para o mais antigo. */
function timeline({ person, notes, tasks, events }: Omit<FichaData, "sharedName">): Entry[] {
  const entries: Entry[] = [
    ...notes.map((note) => ({
      id: note.id,
      day: note.day,
      stamp: note.createdAt,
      title: NOTE_KINDS.find((kind) => kind.id === note.kind)?.name ?? "Anotação",
      body: note.body,
      note,
    })),
    ...events.map((event) => ({
      id: `e-${event.id}`,
      day: brazilDay(event.start),
      stamp: event.start,
      title: eventTitle(event),
    })),
    ...tasks.flatMap((task) =>
      task.doneAt
        ? [{ id: `t-${task.id}`, day: brazilDay(task.doneAt), stamp: task.doneAt, title: `Concluído: ${task.title}` }]
        : [],
    ),
  ];
  if (person.createdAt) {
    entries.push({
      id: "cadastro",
      day: brazilDay(person.createdAt),
      stamp: person.createdAt,
      title: person.origin ? `Cadastrado, veio de ${person.origin}` : "Cadastrado",
    });
  }
  return entries.sort((a, b) => b.day.localeCompare(a.day) || b.stamp.localeCompare(a.stamp));
}

function dayLabel(day: string) {
  const since = sinceLabel(day);
  return since === "Hoje" || since === "Ontem" ? since : formatDay(day);
}

export function History({
  data,
  saving,
  onAdd,
  onRemove,
}: {
  data: Omit<FichaData, "sharedName">;
  saving: boolean;
  onAdd: (note: { kind: NoteKind; body: string; day: string }, done: () => void) => void;
  onRemove: (note: Note) => void;
}) {
  const entries = timeline(data);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <NewNote saving={saving} onAdd={onAdd} />
        <ul className="divide-y border-t">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-start gap-3 py-3 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium break-words">{entry.title}</p>
                <p className="text-muted-foreground text-xs">{dayLabel(entry.day)}</p>
                {entry.body && <p className="mt-1 text-sm break-words whitespace-pre-wrap">{entry.body}</p>}
              </div>
              {entry.note && (
                <RowActions
                  label={`${entry.title} de ${formatDay(entry.day)}`}
                  disabled={saving}
                  onDelete={() => entry.note && onRemove(entry.note)}
                />
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function NewNote({
  saving,
  onAdd,
}: {
  saving: boolean;
  onAdd: (note: { kind: NoteKind; body: string; day: string }, done: () => void) => void;
}) {
  const [error, setError] = useState<"body" | "day" | null>(null);
  const today = todayInBrazil();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const kind = String(data.get("kind")) as NoteKind;
    const body = String(data.get("body") ?? "").trim();
    const day = String(data.get("day") ?? "") || today;
    if (kind === "anotacao" && !body) return setError("body");
    if (day > today) return setError("day");
    setError(null);
    onAdd({ kind, body, day }, () => form.reset());
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      <FieldGroup className="gap-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[12rem_11rem]">
          <Field className="gap-1.5">
            <FieldLabel htmlFor="note-kind">Como foi</FieldLabel>
            <NativeSelect id="note-kind" name="kind" defaultValue="whatsapp" className="w-full">
              {NOTE_KINDS.map((kind) => (
                <NativeSelectOption key={kind.id} value={kind.id}>
                  {kind.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field className="gap-1.5" data-invalid={error === "day"}>
            <FieldLabel htmlFor="note-day">Dia</FieldLabel>
            <Input id="note-day" name="day" type="date" defaultValue={today} max={today} />
            {error === "day" && <FieldError>Escolha hoje ou antes.</FieldError>}
          </Field>
        </div>
        <Field className="gap-1.5" data-invalid={error === "body"}>
          <FieldLabel htmlFor="note-body">O que aconteceu</FieldLabel>
          <Textarea id="note-body" name="body" maxLength={1000} rows={2} aria-invalid={error === "body"} />
          {error === "body" && <FieldError>Escreva a anotação.</FieldError>}
        </Field>
      </FieldGroup>
      <Button type="submit" className="self-start" disabled={saving}>
        {saving ? "Salvando..." : "Registrar"}
      </Button>
    </form>
  );
}
