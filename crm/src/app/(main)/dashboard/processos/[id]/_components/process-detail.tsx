"use client";

import { type Dispatch, type FormEvent, type SetStateAction, useState } from "react";

import Link from "next/link";

import { differenceInCalendarDays, parseISO } from "date-fns";
import { Check, ChevronLeft, Pencil, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { formatDay, todayInBrazil } from "@/lib/brazil-date";
import { useSave } from "@/lib/use-save.client";
import {
  addProcessNote,
  addRecord,
  deleteProcessNote,
  deleteRecord,
  setRecordStatus,
  updateRecord,
} from "@/server/data-actions";

import { byDue, dueText, RECORDS, type RecordItem } from "../../../_components/records/data";
import { RecordDialog, type RecordValues } from "../../../_components/records/record-dialog";
import { RowActions } from "../../../_components/row-actions";
import type { ProcessData, ProcessNote } from "./data";

/** O dia em que o prazo vence e quantos dias faltam, como o resto do SIGRA conta. */
function withDays(item: RecordValues): RecordValues & { dueInDays?: number } {
  return {
    ...item,
    dueInDays: item.due ? differenceInCalendarDays(parseISO(item.due), parseISO(todayInBrazil())) : undefined,
  };
}

/** Um processo: o que é, os prazos dele e o que já aconteceu. */
export function ProcessDetail({ data: saved, demo }: { data: ProcessData; demo: boolean }) {
  const [local, setLocal] = useState(saved);
  const data = demo ? local : saved;
  const { process, deadlines, notes } = data;
  const { saving, run } = useSave();
  const [editing, setEditing] = useState(false);
  const statuses = RECORDS.processos.statuses;

  function changeProcess(change: Partial<RecordItem>) {
    setLocal((current) => ({ ...current, process: { ...current.process, ...change } }));
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 self-start">
        <Link href="/dashboard/processos" prefetch={false}>
          <ChevronLeft aria-hidden data-icon="inline-start" />
          Processos
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h1 className="text-3xl leading-none font-normal tracking-tight break-words">{process.name}</h1>
          {process.detail && <p className="text-muted-foreground text-sm">{process.detail}</p>}
          <p className="text-muted-foreground text-sm break-words tabular-nums">
            {[process.caseNumber, process.court].filter(Boolean).join(" · ") || "Sem número e vara. Toque em Editar."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            size="sm"
            aria-label="Situação do processo"
            value={process.status}
            disabled={saving}
            onChange={(event) => {
              const status = event.target.value;
              if (demo) return changeProcess({ status });
              run(() => setRecordStatus({ kind: "processos", id: process.id, status }));
            }}
          >
            {statuses.map((option) => (
              <NativeSelectOption key={option} value={option}>
                {option}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden data-icon="inline-start" />
            Editar
          </Button>
        </div>
      </div>

      {editing && (
        <RecordDialog
          kind="processos"
          open
          onOpenChange={(open) => !open && setEditing(false)}
          title="Editar processo"
          item={process}
          saved={!demo}
          saving={saving}
          onSubmit={(item) => {
            if (demo) {
              changeProcess(item);
              return setEditing(false);
            }
            run(
              () => updateRecord({ kind: "processos", id: process.id, ...item }),
              () => setEditing(false),
            );
          }}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Deadlines process={process} deadlines={deadlines} demo={demo} saving={saving} run={run} setLocal={setLocal} />
        <Notes process={process} notes={notes} demo={demo} saving={saving} run={run} setLocal={setLocal} />
      </div>
    </div>
  );
}

interface SectionProps {
  process: RecordItem;
  demo: boolean;
  saving: boolean;
  run: ReturnType<typeof useSave>["run"];
  setLocal: Dispatch<SetStateAction<ProcessData>>;
}

function Deadlines({ process, deadlines, demo, saving, run, setLocal }: SectionProps & { deadlines: RecordItem[] }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<RecordItem | null>(null);
  const sorted = [...deadlines].sort(byDue);

  function change(update: (list: RecordItem[]) => RecordItem[]) {
    setLocal((current) => ({ ...current, deadlines: update(current.deadlines) }));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Prazos</CardTitle>
        <CardAction>
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus aria-hidden data-icon="inline-start" />
            Novo prazo
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum prazo neste processo.</p>
        ) : (
          <ul className="divide-y">
            {sorted.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 grow basis-44">
                  <p className="text-sm font-medium break-words">{item.name}</p>
                  <p className="text-muted-foreground text-xs">{item.due ? formatDay(item.due) : "Sem data"}</p>
                </div>
                <div className="flex items-center gap-2">
                  {item.status === "Cumprido" ? (
                    <Badge variant="outline">Cumprido</Badge>
                  ) : (
                    <>
                      {item.dueInDays !== undefined && (
                        <Badge variant={item.dueInDays < 0 ? "destructive" : "secondary"}>
                          {dueText(item.dueInDays)}
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={saving}
                        onClick={() => {
                          if (demo) {
                            return change((list) =>
                              list.map((other) => (other.id === item.id ? { ...other, status: "Cumprido" } : other)),
                            );
                          }
                          run(() => setRecordStatus({ kind: "prazos", id: item.id, status: "Cumprido" }));
                        }}
                      >
                        <Check aria-hidden data-icon="inline-start" />
                        Cumprido
                      </Button>
                    </>
                  )}
                  <RowActions
                    label={item.name}
                    disabled={saving}
                    onEdit={() => setEditing(item)}
                    onDelete={() => {
                      if (demo) return change((list) => list.filter((other) => other.id !== item.id));
                      run(() => deleteRecord({ kind: "prazos", id: item.id }));
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {adding && (
        <RecordDialog
          kind="prazos"
          open
          onOpenChange={(open) => !open && setAdding(false)}
          title="Novo prazo"
          processes={[process]}
          processId={process.id}
          saved={!demo}
          saving={saving}
          onSubmit={(item) => {
            if (demo) {
              change((list) => [...list, { ...withDays(item), id: `novo-${list.length + 1}` }]);
              return setAdding(false);
            }
            run(
              () => addRecord({ kind: "prazos", ...item }),
              () => setAdding(false),
            );
          }}
        />
      )}
      {editing && (
        <RecordDialog
          key={editing.id}
          kind="prazos"
          open
          onOpenChange={(open) => !open && setEditing(null)}
          title="Editar prazo"
          item={editing}
          processes={[process]}
          processId={process.id}
          saved={!demo}
          saving={saving}
          onSubmit={(item) => {
            if (demo) {
              change((list) =>
                list.map((other) => (other.id === editing.id ? { ...other, ...withDays(item) } : other)),
              );
              return setEditing(null);
            }
            run(
              () => updateRecord({ kind: "prazos", id: editing.id, ...item }),
              () => setEditing(null),
            );
          }}
        />
      )}
    </Card>
  );
}

function Notes({ process, notes, demo, saving, run, setLocal }: SectionProps & { notes: ProcessNote[] }) {
  const [error, setError] = useState<"body" | "day" | null>(null);
  const today = todayInBrazil();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = String(data.get("body") ?? "").trim();
    const day = String(data.get("day") ?? "") || today;
    if (!body) return setError("body");
    if (day > today) return setError("day");
    setError(null);
    if (demo) {
      setLocal((current) => ({
        ...current,
        notes: [
          { id: `novo-${current.notes.length + 1}`, day, body, createdAt: new Date().toISOString() },
          ...current.notes,
        ].sort((a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt)),
      }));
      return form.reset();
    }
    run(
      () => addProcessNote({ recordId: process.id, body, day }),
      () => form.reset(),
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Andamentos</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5 sm:max-w-44" data-invalid={error === "day"}>
              <FieldLabel htmlFor="process-note-day">Dia</FieldLabel>
              <Input id="process-note-day" name="day" type="date" defaultValue={today} max={today} />
              {error === "day" && <FieldError>Escolha hoje ou antes.</FieldError>}
            </Field>
            <Field className="gap-1.5" data-invalid={error === "body"}>
              <FieldLabel htmlFor="process-note-body">O que aconteceu</FieldLabel>
              <Textarea id="process-note-body" name="body" maxLength={1000} rows={2} aria-invalid={error === "body"} />
              {error === "body" && <FieldError>Escreva o andamento.</FieldError>}
            </Field>
          </FieldGroup>
          <Button type="submit" className="self-start" disabled={saving}>
            {saving ? "Salvando..." : "Anotar"}
          </Button>
        </form>
        {notes.length === 0 ? (
          <p className="text-muted-foreground border-t pt-4 text-sm">Nada anotado ainda.</p>
        ) : (
          <ul className="divide-y border-t">
            {notes.map((note) => (
              <li key={note.id} className="flex items-start gap-3 py-3 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="text-muted-foreground text-xs">{formatDay(note.day)}</p>
                  <p className="text-sm break-words whitespace-pre-wrap">{note.body}</p>
                </div>
                <RowActions
                  label={`o andamento de ${formatDay(note.day)}`}
                  disabled={saving}
                  onDelete={() => {
                    if (demo) {
                      return setLocal((current) => ({
                        ...current,
                        notes: current.notes.filter((other) => other.id !== note.id),
                      }));
                    }
                    run(() => deleteProcessNote({ id: note.id }));
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
