"use client";

import { type FormEvent, useState } from "react";

import { cn } from "cn";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { Plus, Search, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { PROPERTY_FIELDS, PROPERTY_TEMPLATE, readProperties, template } from "@/lib/import";
import type { Covers } from "@/lib/photos";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency, parseAmount, searchable } from "@/lib/utils";
import { addRecord, deleteRecord, importProperties, setRecordStatus, updateRecord } from "@/server/data-actions";

import { ImportDialog } from "../import/import-dialog";
import { ModuleHeader } from "../module-header";
import { RowActions } from "../row-actions";
import { DEALS, type Deal, dueText, RECORDS, type RecordItem, type RecordKind } from "./data";
import { CoverButton, PhotosDialog } from "./photos";

/** Lista com situação, para matrículas, turmas, processos, prazos, imóveis e contratos. */
type Suggestions = { name?: string[]; detail?: string[] };

export function Records({
  kind,
  saved,
  suggestions,
  covers,
}: {
  kind: RecordKind;
  saved: RecordItem[] | null;
  /** A capa de cada imóvel. null: sem fotos nesta tela. */
  covers?: Covers | null;
  /** Cadastros que já existem, para escolher sem digitar de novo. */
  suggestions?: Suggestions;
}) {
  const config = RECORDS[kind];
  const [samples, setSamples] = useState<RecordItem[]>(() =>
    config.items.map((item, index) => ({ ...item, id: String(index + 1) })),
  );
  const items = saved ?? samples;
  const { saving, run } = useSave();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<RecordItem | null>(null);
  const [photosOf, setPhotosOf] = useState<RecordItem | null>(null);
  useQuickCreate(() => setAdding(true));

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
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden data-icon="inline-start" />
          {config.article} {config.noun}
        </Button>
        {saved && kind === "imoveis" && (
          <>
            <Button variant="outline" onClick={() => setImporting(true)}>
              <Upload aria-hidden data-icon="inline-start" />
              Importar planilha
            </Button>
            <ImportDialog
              open={importing}
              onOpenChange={setImporting}
              noun={["imóvel", "imóveis"]}
              fields={PROPERTY_FIELDS}
              template={{ fileName: "modelo-imoveis.csv", content: template(PROPERTY_TEMPLATE) }}
              preview={(rows, mapping) => readProperties(rows, mapping, { existing: saved })}
              describe={(item) => ({
                title: item.name,
                detail: [
                  item.detail,
                  item.deal === "venda" ? "Venda" : "Aluguel",
                  item.value && formatCurrency(item.value),
                  item.status,
                ]
                  .filter(Boolean)
                  .join(" · "),
              })}
              send={importProperties}
              onImported={() => {
                setStatus(null);
                setQuery("");
              }}
            />
          </>
        )}
        <RecordDialog
          kind={kind}
          suggestions={suggestions}
          open={adding}
          onOpenChange={setAdding}
          title={`${config.article} ${config.noun}`}
          saved={saved !== null}
          saving={saving}
          onSubmit={(item) => {
            const finish = () => {
              setStatus(null);
              setQuery("");
              setAdding(false);
            };
            if (saved) return run(() => addRecord({ kind, ...item }), finish);
            const dueInDays = item.due ? differenceInCalendarDays(parseISO(item.due), new Date()) : undefined;
            setSamples((list) => [{ ...item, dueInDays, id: String(list.length + 1) }, ...list]);
            finish();
          }}
        />
        {editing && (
          <RecordDialog
            key={editing.id}
            kind={kind}
            suggestions={suggestions}
            open
            onOpenChange={(open) => !open && setEditing(null)}
            title={`Editar ${config.noun}`}
            item={editing}
            saved
            saving={saving}
            onSubmit={(item) =>
              run(
                () => updateRecord({ kind, id: editing.id, ...item }),
                () => setEditing(null),
              )
            }
          />
        )}
      </ModuleHeader>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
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
              <div className="flex min-w-0 items-center gap-3">
                {covers && <CoverButton name={item.name} cover={covers[item.id]} onClick={() => setPhotosOf(item)} />}
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-muted-foreground text-xs">{item.detail}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                {item.dueInDays !== undefined && item.status !== "Cumprido" && (
                  <Badge variant={item.dueInDays < 0 ? "destructive" : "secondary"}>{dueText(item.dueInDays)}</Badge>
                )}
                {item.deal && <Badge variant="outline">{item.deal === "venda" ? "Venda" : "Aluguel"}</Badge>}
                {!!item.value && (
                  <span className="text-sm tabular-nums">
                    {formatCurrency(item.value)}
                    {item.deal === "aluguel" && <span className="text-muted-foreground"> /mês</span>}
                  </span>
                )}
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
                {saved && (
                  <RowActions
                    label={item.name}
                    disabled={saving}
                    onEdit={() => setEditing(item)}
                    onDelete={() => run(() => deleteRecord({ kind, id: item.id }))}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {photosOf && <PhotosDialog key={photosOf.id} record={photosOf} onClose={() => setPhotosOf(null)} />}
    </div>
  );
}

interface RecordValues {
  name: string;
  detail: string;
  status: string;
  value?: number;
  deal?: Deal;
  /** "2026-01-31", só nos prazos. */
  due?: string;
}

function RecordDialog({
  kind,
  open,
  onOpenChange,
  title,
  item,
  saved,
  saving,
  onSubmit,
  suggestions,
}: {
  kind: RecordKind;
  suggestions?: Suggestions;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Presente quando é uma edição. */
  item?: RecordItem;
  saved: boolean;
  saving: boolean;
  onSubmit: (item: RecordValues) => void;
}) {
  const config = RECORDS[kind];
  const [nameError, setNameError] = useState(false);
  const submitLabel = item ? "Salvar" : "Adicionar";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("name")) {
      setNameError(true);
      return;
    }
    const value = config.valueLabel ? parseAmount(text("value")) : Number.NaN;
    onSubmit({
      name: text("name"),
      detail: text("detail"),
      status: text("status"),
      value: value > 0 ? value : undefined,
      deal: config.hasDeal ? (text("deal") as Deal) : undefined,
      due: config.hasDue ? text("due") || format(new Date(), "yyyy-MM-dd") : undefined,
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
              <FieldLabel htmlFor="record-name">{config.nameLabel}</FieldLabel>
              <Input
                id="record-name"
                name="name"
                autoComplete="off"
                list="record-names"
                defaultValue={item?.name}
                aria-invalid={nameError}
              />
              <datalist id="record-names">
                {suggestions?.name?.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
              {nameError && <FieldError>Preencha este campo.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="record-detail">{config.detailLabel}</FieldLabel>
              <Input
                id="record-detail"
                name="detail"
                autoComplete="off"
                list="record-details"
                defaultValue={item?.detail}
              />
              <datalist id="record-details">
                {suggestions?.detail?.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </Field>
            {config.hasDeal && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-deal">Tipo de negócio</FieldLabel>
                <NativeSelect id="record-deal" name="deal" defaultValue={item?.deal ?? "venda"}>
                  {DEALS.map((deal) => (
                    <NativeSelectOption key={deal.id} value={deal.id}>
                      {deal.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            )}
            {config.valueLabel && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-value">{config.valueLabel}</FieldLabel>
                <Input
                  id="record-value"
                  name="value"
                  inputMode="decimal"
                  placeholder="0,00"
                  autoComplete="off"
                  defaultValue={item?.value?.toLocaleString("pt-BR", { useGrouping: false })}
                />
              </Field>
            )}
            {config.hasDue && (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="record-due">Vence em</FieldLabel>
                <Input
                  id="record-due"
                  name="due"
                  type="date"
                  defaultValue={item?.due ?? format(new Date(), "yyyy-MM-dd")}
                />
              </Field>
            )}
            <Field className="gap-1.5">
              <FieldLabel htmlFor="record-status">Situação</FieldLabel>
              <NativeSelect id="record-status" name="status" defaultValue={item?.status ?? config.statuses[0]}>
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
              {saving ? "Salvando..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
