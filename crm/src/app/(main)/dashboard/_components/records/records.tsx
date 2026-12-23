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
import { formatCurrency, parseAmount } from "@/lib/utils";

import { ModuleHeader } from "../module-header";
import { dueText, RECORDS, type RecordItem, type RecordKind } from "./data";

/** Lista com situação, para matrículas, turmas, processos, prazos, imóveis e contratos. */
export function Records({ kind }: { kind: RecordKind }) {
  const config = RECORDS[kind];
  const [items, setItems] = useState<RecordItem[]>(() =>
    config.items.map((item, index) => ({ ...item, id: index + 1 })),
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const visible = items.filter(
    (item) =>
      (!status || item.status === status) &&
      `${item.name} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader title={config.title} description={`${config.description} Nada é salvo.`} chooseSegment={false}>
        <NewRecord
          kind={kind}
          onAdd={(item) => {
            setItems((list) => [{ ...item, id: Math.max(0, ...list.map((other) => other.id)) + 1 }, ...list]);
            setStatus(null);
            setQuery("");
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
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">Nada encontrado.</p>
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
                  onChange={(event) =>
                    setItems((list) =>
                      list.map((other) => (other.id === item.id ? { ...other, status: event.target.value } : other)),
                    )
                  }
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

function NewRecord({ kind, onAdd }: { kind: RecordKind; onAdd: (item: Omit<RecordItem, "id">) => void }) {
  const config = RECORDS[kind];
  const [open, setOpen] = useState(false);
  const [nameError, setNameError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("name")) {
      setNameError(true);
      return;
    }
    let dueInDays: number | undefined;
    if (config.hasDue) dueInDays = text("due") ? differenceInCalendarDays(parseISO(text("due")), new Date()) : 0;
    onAdd({
      name: text("name"),
      detail: text("detail"),
      status: text("status"),
      value: config.valueLabel ? parseAmount(text("value")) || undefined : undefined,
      dueInDays,
    });
    setOpen(false);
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
          <DialogDescription>Fica na lista até você sair da tela. Nada é salvo.</DialogDescription>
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
            <Button type="submit">Adicionar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
