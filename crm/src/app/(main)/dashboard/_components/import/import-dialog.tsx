"use client";

import { type ChangeEvent, useState, useTransition } from "react";

import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { guessMapping, headerIndex, type ImportField, MAX_ROWS, type Mapping, type Preview } from "@/lib/import";
import { readSpreadsheet, SpreadsheetError } from "@/lib/spreadsheet";
import type { SaveResult } from "@/server/data-actions";

/** Quantas linhas vão em cada pedido ao servidor. */
const BATCH = 200;
const SHOWN = 3;
const SHOWN_SKIPPED = 5;

const number = (value: number) => value.toLocaleString("pt-BR");

/** "A", "B"... "AA", como no Excel. */
function columnName(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : columnName(Math.floor(index / 26) - 1) + letter;
}

interface Sheet {
  name: string;
  rows: string[][];
  mapping: Mapping;
}

export function ImportDialog<T>({
  open,
  onOpenChange,
  noun,
  fields,
  template,
  preview,
  describe,
  send,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "interessado" e "interessados". */
  noun: [one: string, many: string];
  fields: ImportField[];
  template: { fileName: string; content: string };
  preview: (rows: string[][], mapping: Mapping) => Preview<T>;
  describe: (item: T) => { title: string; detail: string };
  /** Grava uma parte das linhas. */
  send: (items: T[]) => Promise<SaveResult>;
  onImported: () => void;
}) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [sending, startTransition] = useTransition();

  // Só há planilha na tela depois de achar a linha dos nomes das colunas.
  const header = sheet ? sheet.rows[headerIndex(sheet.rows)] : [];
  const width = sheet ? Math.max(0, ...sheet.rows.map((row) => row.length)) : 0;
  const columns = Array.from({ length: width }, (_, index) => header[index]?.trim() || `Coluna ${columnName(index)}`);
  const result = sheet ? preview(sheet.rows, sheet.mapping) : null;
  const missing = sheet ? fields.filter((field) => field.required && sheet.mapping[field.id] === undefined) : [];
  const used = new Set(Object.values(sheet?.mapping ?? {}));
  const ignored = header.map((title) => title?.trim()).filter((title, index) => title && !used.has(index));
  const total = result?.items.length ?? 0;
  const label = (count: number) => `${number(count)} ${count === 1 ? noun[0] : noun[1]}`;

  function close(value: boolean) {
    // Fechar no meio deixaria a pessoa sem saber o que entrou.
    if (sending) return;
    if (!value) {
      setSheet(null);
      setError("");
      setProgress(null);
    }
    onOpenChange(value);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const rows = await readSpreadsheet(file);
      const start = headerIndex(rows);
      const filled = rows.slice(start + 1).filter((row) => row.some((cell) => cell.trim())).length;
      if (start < 0 || filled === 0) {
        return setError("A planilha precisa dos nomes das colunas na primeira linha e pelo menos uma linha embaixo.");
      }
      if (filled > MAX_ROWS) {
        return setError(
          `São ${number(filled)} linhas. Importe até ${number(MAX_ROWS)} por vez: divida a planilha em partes.`,
        );
      }
      setSheet({ name: file.name, rows, mapping: guessMapping(rows[start], fields) });
    } catch (problem) {
      setError(problem instanceof SpreadsheetError ? problem.message : "Não consegui ler este arquivo.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([template.content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = template.fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  function importAll(items: T[]) {
    startTransition(async () => {
      let done = 0;
      setProgress({ done, total: items.length });
      // De trás para a frente: a lista mostra os mais novos primeiro, e assim fica na ordem da planilha.
      for (let start = Math.floor((items.length - 1) / BATCH) * BATCH; start >= 0; start -= BATCH) {
        const part = items.slice(start, start + BATCH);
        let saved: SaveResult;
        try {
          saved = await send(part);
        } catch {
          saved = { ok: false, error: "Sem conexão com o servidor." };
        }
        if (!saved.ok) {
          setProgress(null);
          setError(
            done === 0
              ? saved.error
              : `${saved.error} Entraram ${label(done)} de ${number(items.length)}. Tente de novo: quem já entrou não se repete.`,
          );
          return;
        }
        done += part.length;
        setProgress({ done, total: items.length });
      }
      toast.success(done === 1 ? `1 ${noun[0]} importado.` : `${label(done)} importados.`);
      setSheet(null);
      setError("");
      setProgress(null);
      onImported();
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Importar {noun[1]}</DialogTitle>
          <DialogDescription>
            Envie uma planilha .xlsx ou .csv com o nome das colunas na primeira linha. Nada é gravado antes de você
            confirmar.
          </DialogDescription>
        </DialogHeader>

        {!sheet && (
          <div className="flex flex-col gap-3">
            <Field className="gap-1.5" data-invalid={!!error}>
              <FieldLabel htmlFor="import-file">Planilha</FieldLabel>
              <Input
                id="import-file"
                type="file"
                accept=".xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                aria-invalid={!!error}
                onChange={choose}
              />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Button variant="outline" className="self-start" onClick={download}>
              <Download aria-hidden data-icon="inline-start" />
              Baixar modelo
            </Button>
          </div>
        )}

        {sheet && result && (
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet aria-hidden className="text-muted-foreground size-4 shrink-0" />
              <p className="min-w-0 flex-1 truncate">{sheet.name}</p>
              <Button
                variant="ghost"
                size="sm"
                disabled={sending}
                onClick={() => {
                  setSheet(null);
                  setError("");
                }}
              >
                Trocar arquivo
              </Button>
            </div>

            <fieldset className="grid gap-3 sm:grid-cols-2" disabled={sending}>
              <legend className="mb-2 font-medium">De que coluna vem cada campo</legend>
              {fields.map((field) => (
                <Field key={field.id} className="min-w-0 gap-1.5">
                  <FieldLabel htmlFor={`import-${field.id}`}>{field.label}</FieldLabel>
                  <NativeSelect
                    id={`import-${field.id}`}
                    className="w-full"
                    value={sheet.mapping[field.id] ?? ""}
                    onChange={(event) => {
                      const column = event.target.value === "" ? undefined : Number(event.target.value);
                      setError("");
                      setSheet({ ...sheet, mapping: { ...sheet.mapping, [field.id]: column } });
                    }}
                  >
                    <NativeSelectOption value="">Não importar</NativeSelectOption>
                    {columns.map((column, index) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a própria coluna.
                      <NativeSelectOption key={index} value={index}>
                        {column}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              ))}
            </fieldset>

            <div className="bg-muted/50 flex min-w-0 flex-col gap-2 rounded-lg p-3" aria-live="polite">
              {missing.length > 0 ? (
                <p>Escolha a coluna de {missing.map((field) => field.label).join(" e ")}.</p>
              ) : (
                <>
                  <p className="font-medium">
                    {total === 0 ? "Nenhuma linha para importar" : `Vão entrar ${label(total)}`}
                  </p>
                  {total > 0 && (
                    <ul className="flex flex-col gap-1">
                      {result.items.slice(0, SHOWN).map((item, index) => {
                        const { title, detail } = describe(item);
                        return (
                          // biome-ignore lint/suspicious/noArrayIndexKey: prévia que não muda de ordem.
                          <li key={index} className="min-w-0">
                            <p className="truncate">{title}</p>
                            <p className="text-muted-foreground truncate text-xs">{detail}</p>
                          </li>
                        );
                      })}
                      {total > SHOWN && (
                        <li className="text-muted-foreground text-xs">e mais {number(total - SHOWN)}</li>
                      )}
                    </ul>
                  )}
                  {result.skipped.length > 0 && (
                    <div>
                      <p className="font-medium">
                        {result.skipped.length === 1
                          ? "1 linha fica de fora"
                          : `${number(result.skipped.length)} linhas ficam de fora`}
                      </p>
                      <ul className="text-muted-foreground text-xs">
                        {result.skipped.slice(0, SHOWN_SKIPPED).map((row) => (
                          <li key={row.line}>
                            Linha {row.line}: {row.reason}
                          </li>
                        ))}
                        {result.skipped.length > SHOWN_SKIPPED && (
                          <li>e mais {number(result.skipped.length - SHOWN_SKIPPED)}</li>
                        )}
                      </ul>
                    </div>
                  )}
                  {result.notes.map((note) => (
                    <p key={note} className="text-xs">
                      {note}
                    </p>
                  ))}
                  {ignored.length > 0 && (
                    <p className="text-muted-foreground text-xs">Colunas que não entram: {ignored.join(", ")}.</p>
                  )}
                </>
              )}
            </div>
            {error && <FieldError>{error}</FieldError>}
          </div>
        )}

        {sheet && (
          <DialogFooter>
            <Button
              disabled={sending || missing.length > 0 || total === 0}
              onClick={() => importAll(result?.items ?? [])}
            >
              {sending && progress
                ? `Importando ${number(progress.done)} de ${number(progress.total)}...`
                : `Importar ${total > 0 ? label(total) : noun[1]}`}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
