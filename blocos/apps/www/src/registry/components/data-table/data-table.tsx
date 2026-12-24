"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Checkbox } from "@blocos/blocks-ui/components/checkbox";
import { Input } from "@blocos/blocks-ui/components/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@blocos/blocks-ui/components/table";
import { cn } from "cn";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

export type DataTableColumn<T> = {
  id: string;
  header: string;
  /** Valor usado para buscar, ordenar e, sem `cell`, para mostrar. */
  value: (row: T) => string | number;
  cell?: (row: T) => ReactNode;
  /** Colunas ordenáveis por padrão; use `false` para desligar. */
  sortable?: boolean;
  align?: "end";
};

export type DataTableProps<T> = {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  /** Nome da tabela para leitores de tela, como "Clientes". */
  label: string;
  pageSize?: number;
  searchPlaceholder?: string;
  emptyMessage?: string;
  selectable?: boolean;
  onSelectionChange?: (rows: T[]) => void;
  className?: string;
};

const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function DataTable<T>({
  data,
  columns,
  getRowId,
  label,
  pageSize = 5,
  searchPlaceholder = "Buscar",
  emptyMessage = "Nenhum resultado.",
  selectable = false,
  onSelectionChange,
  className,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ id: string; desc: boolean } | null>(null);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const query = normalize(search.trim());
  const filtered = query
    ? data.filter((row) => columns.some((column) => normalize(String(column.value(row))).includes(query)))
    : data;
  const sortColumn = sort ? columns.find((column) => column.id === sort.id) : undefined;
  const sorted = sortColumn
    ? [...filtered].sort((left, right) => {
        const a = sortColumn.value(left);
        const b = sortColumn.value(right);
        const order = typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b));
        return sort?.desc ? -order : order;
      })
    : filtered;
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const rows = sorted.slice(current * pageSize, (current + 1) * pageSize);
  const allOnPage = rows.length > 0 && rows.every((row) => selected.has(getRowId(row)));

  function select(ids: string[], checked: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    setSelected(next);
    onSelectionChange?.(data.filter((row) => next.has(getRowId(row))));
  }

  return (
    <div data-slot="data-table" className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
      <Input
        type="search"
        aria-label={`Buscar em ${label}`}
        placeholder={searchPlaceholder}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(0);
        }}
        className="max-w-xs bg-card"
      />
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table aria-label={label}>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Selecionar todas as linhas desta página"
                    checked={allOnPage}
                    onCheckedChange={(checked) => select(rows.map(getRowId), checked)}
                  />
                </TableHead>
              )}
              {columns.map((column) => {
                const sortable = column.sortable !== false;
                const active = sort?.id === column.id ? sort : null;
                const Icon = !active ? ArrowUpDownIcon : active.desc ? ArrowDownIcon : ArrowUpIcon;
                return (
                  <TableHead
                    key={column.id}
                    aria-sort={active ? (active.desc ? "descending" : "ascending") : undefined}
                    className={cn(column.align === "end" && "text-right")}
                  >
                    {sortable ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn(column.align === "end" ? "-mr-2.5" : "-ml-2.5")}
                        onClick={() => {
                          setSort({ id: column.id, desc: active ? !active.desc : false });
                          setPage(0);
                        }}
                      >
                        {column.header}
                        <Icon aria-hidden="true" data-icon="inline-end" />
                      </Button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => {
              const id = getRowId(row);
              return (
                <TableRow key={id} data-state={selected.has(id) ? "selected" : undefined}>
                  {selectable && (
                    <TableCell>
                      <Checkbox
                        aria-label={`Selecionar ${String(columns[0]?.value(row) ?? id)}`}
                        checked={selected.has(id)}
                        onCheckedChange={(checked) => select([id], checked)}
                      />
                    </TableCell>
                  )}
                  {columns.map((column) => (
                    <TableCell key={column.id} className={cn(column.align === "end" && "text-right tabular-nums")}>
                      {column.cell ? column.cell(row) : column.value(row)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p role="status" className="tabular-nums">
          {selectable && selected.size > 0 ? `${selected.size} selecionado(s) · ` : ""}
          {sorted.length} {sorted.length === 1 ? "registro" : "registros"}
        </p>
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Página {current + 1} de {pages}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Página anterior"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Próxima página"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
    </div>
  );
}
