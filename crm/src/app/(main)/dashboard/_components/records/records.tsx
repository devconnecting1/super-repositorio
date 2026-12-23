"use client";

import { type FormEvent, useState } from "react";

import { cn } from "cn";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { Plus, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency, parseAmount, searchable } from "@/lib/utils";
import { addRecord, setRecordStatus } from "@/server/data-actions";

import { ModuleHeader } from "../module-header";
import { dueText, RECORDS, type RecordItem, type RecordKind } from "./data";

/** Lista com situação, para matrículas, turmas, processos, prazos, imóveis e contratos. */
export function Records({ kind, saved }: { kind: RecordKind; saved: RecordItem[] | null }) {
  const config = RECORDS[kind];
  const [samples, setSamples] = useState<RecordItem[]>(() =>
    config.items.map((item, index) => ({ ...item, id: String(index + 1) })),
  );
  const items = saved ?? samples;
  const { saving, run } = useSave();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  function changeStatus(item: RecordItem, next: string) {
    if (saved) return run(() => setRecordStatus({ kind, id: item.id, status: next }));
    setSamples((list) => list.map((other) => (other.id === item.id ? { ...other, status: next } : other)));
  }

  const term = searchable(query);
  const visible = items.filter(
    (item) => (!status || item.status === status) && searchable(`${item.name} ${item.detail}`).includes(term),
  );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title={config.title}
        description={`${config.description} ${saved ? "Salvo na conta da sua empresa." : "Nada é salvo."}`}
        chooseSegment={false}
      >
        <NewRecord
          kind={kind}
          saved={saved !== null}
          saving={saving}
          onAdd={({ due, ...item }, done) => {
            const finish = () => {
              setStatus(null);
              setQuery("");
              done();
            };
            if (saved) return run(() => addRecord({ kind, ...item, due }), finish);
            const dueInDays = due ? differenceInCalendarDays(parseISO(due), new Date()) : undefined;
            setSamples((list) => [{ ...item, dueInDays, id: String(list.length + 1) }, ...list]);
            finish();
          }}
        />
      </ModuleHeader>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {config.statuses.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={status === option}
            onClick={() => setStatus((current) => (current === option ? null : option))}
            className={cn(
              "bg-card hover:bg-muted/50 focus-visible:ring-ring/50 rounded-lg border p-3 text-left outline-none focus-visible:ring-3",
              status === option && "border-primary bg-muted",
            )}
          >
            <span className="text-muted-foreground block text-xs">{option}</span>
            <span className="text-2xl tabular-nums">{items.filter((item) => item.status === option).length}</span>
          </button>
        ))}
      </div>

      <div className="relative sm:max-w-sm">
        <Search aria-hidden className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          type="search"
          aria-label="Buscar"
          placeholder="Buscar"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-8"
        />
      </div>

      {visible.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">
          {items.length === 0 ? "A lista está vazia. Comece pelo botão acima." : "Nada encontrado."}
        </p>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {visible.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-2 p-3 md:flex-row md:items-center md:justify-between md:gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-muted-foreground text-xs">{item.detail}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                {item.dueInDays !== undefined && item.status !== "Cumprido" && (
                  <Badge variant={item.dueInDays < 0 ? "destructive" : "secondary"}>{dueText(item.dueInDays)}</Badge>
                )}
                {!!item.value && <span className="text-sm tabular-nums">{formatCurrency(item.value)}</span>}
                <NativeSelect
                  size="sm"
                  className="ml-auto"
                  aria-label={`Situação de ${item.name}`}
                  value={item.status}
                  disabled={saving}
                  onChange={(event) => changeStatus(item, event.target.value)}
                >
                  {config.statuses.map((option) => (
                    <NativeSelectOption key={option} value={option}>
                      {option}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface NewRecordInput {
  name: string;
  detail: string;
  status: string;
  value?: number;
  /** "2026-01-31", só nos prazos. */
  due?: string;
}

function NewRecord({
  kind,
  saved,
  saving,
  onAdd,
}: {
  kind: RecordKind;
  saved: boolean;
  saving: boolean;
  onAdd: (item: NewRecordInput, done: () => void) => void;
}) {
  const config = RECORDS[kind];
  const [open, setOpen] = useState(false);
  const [nameError, setNameError] = useState(false);
  useQuickCreate(() => setOpen(true));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("name")) {
      setNameError(true);
      return;
    }
    const value = config.valueLabel ? parseAmount(text("value")) : Number.NaN;
    onAdd(
      {
        name: text("name"),
        detail: text("detail"),
        status: text("status"),
        value: value > 0 ? value : undefined,
        due: config.hasDue ? text("due") || format(new Date(), "yyyy-MM-dd") : undefined,
      },
      () => setOpen(false),
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setNameError(false);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden data-icon="inline-start" />
          {config.article} {config.noun}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {config.article} {config.noun}
          </DialogTitle>
          <DialogDescription>
            {saved ? "Fica salvo na conta da sua empresa." : "Fica na lista até você sair da tela. Nada é salvo."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={nameError}>
              <FieldLabel htmlFor="record-name">{config.nameLabel}</FieldLabel>
              <Input id="record-name" name="name" autoComplete="off" aria-invalid={nameError} />
              {nameError && <FieldError>Preencha este campo.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="record-detail">{config.detailLabel}</FieldLabel>
              <Input id="record-detail" name="detail" autoComplete="off" />
            </Field>
            {config.valueLabel && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-value">{config.valueLabel}</FieldLabel>
                <Input id="record-value" name="value" inputMode="decimal" placeholder="0,00" autoComplete="off" />
              </Field>
            )}
            {config.hasDue && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-due">Vence em</FieldLabel>
                <Input id="record-due" name="due" type="date" defaultValue={format(new Date(), "yyyy-MM-dd")} />
              </Field>
            )}
            <Field className="gap-1.5">
              <FieldLabel htmlFor="record-status">Situação</FieldLabel>
              <NativeSelect id="record-status" name="status" defaultValue={config.statuses[0]}>
                {config.statuses.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {option}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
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
