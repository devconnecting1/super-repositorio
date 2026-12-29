"use client";

import { useState } from "react";

import Link from "next/link";

import { cn } from "cn";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { Plus, Search, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PROPERTY_FIELDS, PROPERTY_TEMPLATE, readProperties, template } from "@/lib/import";
import type { Covers } from "@/lib/photos";
import { useQuickCreate } from "@/lib/use-quick-create.client";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency, searchable } from "@/lib/utils";
import { addRecord, deleteRecord, importProperties, setRecordStatus, updateRecord } from "@/server/data-actions";

import { ImportDialog } from "../import/import-dialog";
import { ModuleHeader } from "../module-header";
import { RowActions } from "../row-actions";
import { byDue, dueText, nextDeadline, RECORDS, type RecordItem, type RecordKind, sampleRecords } from "./data";
import { CoverButton, PhotosDialog } from "./photos";
import { RecordDialog } from "./record-dialog";

/** Lista com situação, para matrículas, turmas, processos, prazos, imóveis e contratos. */
type Suggestions = { name?: string[]; detail?: string[] };

export function Records({
  kind,
  saved,
  suggestions,
  covers,
  processes: savedProcesses,
  deadlines: savedDeadlines,
}: {
  kind: RecordKind;
  saved: RecordItem[] | null;
  /** A capa de cada imóvel. null: sem fotos nesta tela. */
  covers?: Covers | null;
  /** Cadastros que já existem, para escolher sem digitar de novo. */
  suggestions?: Suggestions;
  /** Nos prazos, os processos a que eles podem pertencer. null: apresentação, com os exemplos. */
  processes?: RecordItem[] | null;
  /** Nos processos, os prazos de todos, para avisar o mais próximo. null: apresentação, com os exemplos. */
  deadlines?: RecordItem[] | null;
}) {
  const config = RECORDS[kind];
  const [samples, setSamples] = useState<RecordItem[]>(() => sampleRecords(kind));
  const items = saved ?? samples;
  const processes = kind === "prazos" ? (savedProcesses ?? sampleRecords("processos")) : undefined;
  const deadlines = kind === "processos" ? (savedDeadlines ?? sampleRecords("prazos")) : undefined;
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
  const found = items.filter(
    (item) =>
      (!status || item.status === status) &&
      searchable([item.name, item.detail, item.caseNumber, item.court].join(" ")).includes(term),
  );
  // Prazo se lê pela data; o resto fica na ordem em que entrou.
  const visible = kind === "prazos" ? [...found].sort(byDue) : found;
  // Só o processo que está na conta (ou o de exemplo de fábrica) tem uma página própria.
  const canOpen = (item: RecordItem) =>
    kind === "processos" && (saved !== null || Number(item.id) <= config.items.length);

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
          processes={processes}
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
            processes={processes}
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
          {visible.map((item) => {
            const due = deadlines ? nextDeadline(deadlines, item.id) : undefined;
            const process = item.processId ? processes?.find((other) => other.id === item.processId) : undefined;
            const legal = [item.caseNumber, item.court].filter(Boolean).join(" · ");
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 p-3 md:flex-row md:items-center md:justify-between md:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {covers && <CoverButton name={item.name} cover={covers[item.id]} onClick={() => setPhotosOf(item)} />}
                  <div className="min-w-0">
                    {canOpen(item) ? (
                      <Link
                        href={`/dashboard/processos/${item.id}`}
                        prefetch={false}
                        className="text-sm font-medium hover:underline"
                      >
                        {item.name}
                      </Link>
                    ) : (
                      <p className="text-sm font-medium">{item.name}</p>
                    )}
                    <p className="text-muted-foreground text-xs">{item.detail}</p>
                    {legal && <p className="text-muted-foreground text-xs break-words tabular-nums">{legal}</p>}
                    {process && (
                      <Link
                        href={`/dashboard/processos/${process.id}`}
                        prefetch={false}
                        className="text-xs underline underline-offset-4"
                      >
                        Ver processo {process.caseNumber}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                  {item.dueInDays !== undefined && item.status !== "Cumprido" && (
                    <Badge variant={item.dueInDays < 0 ? "destructive" : "secondary"}>{dueText(item.dueInDays)}</Badge>
                  )}
                  {due !== undefined && item.status !== "Encerrado" && (
                    <Badge variant={due < 0 ? "destructive" : "secondary"}>Prazo {dueText(due).toLowerCase()}</Badge>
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
            );
          })}
        </ul>
      )}

      {photosOf && <PhotosDialog key={photosOf.id} record={photosOf} onClose={() => setPhotosOf(null)} />}
    </div>
  );
}
