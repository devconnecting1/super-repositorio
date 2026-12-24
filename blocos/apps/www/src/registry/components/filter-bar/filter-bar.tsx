"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";
import { Input } from "@blocos/blocks-ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@blocos/blocks-ui/components/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@blocos/blocks-ui/components/select";
import { cn } from "cn";
import { ListFilterIcon, SearchIcon, XIcon } from "lucide-react";
import { useState } from "react";

export type FilterField = {
  id: string;
  label: string;
  /** Com opções, o filtro é escolhido numa lista. Sem elas, é texto livre. */
  options?: string[];
};

export type FilterValue = { query: string; filters: { field: string; value: string }[] };

export type FilterBarProps = {
  fields: FilterField[];
  value: FilterValue;
  onValueChange: (value: FilterValue) => void;
  searchPlaceholder?: string;
  className?: string;
};

export function FilterBar({ fields, value, onValueChange, searchPlaceholder = "Buscar", className }: FilterBarProps) {
  const [open, setOpen] = useState(false);
  const [fieldId, setFieldId] = useState(fields[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const field = fields.find((item) => item.id === fieldId);

  function add() {
    if (!field || !draft.trim()) return;
    const others = value.filters.filter((filter) => filter.field !== field.id);
    onValueChange({ ...value, filters: [...others, { field: field.id, value: draft.trim() }] });
    setDraft("");
    setOpen(false);
  }

  return (
    <div role="search" className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={value.query}
            className="bg-card pl-8"
            onChange={(event) => onValueChange({ ...value, query: event.target.value })}
          />
        </div>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="outline" className="bg-card" />}>
            <ListFilterIcon /> Filtrar
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <form
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                add();
              }}
            >
              <Select
                items={fields.map((item) => ({ value: item.id, label: item.label }))}
                value={fieldId}
                onValueChange={(next) => {
                  setFieldId(String(next));
                  setDraft("");
                }}
              >
                <SelectTrigger className="w-full" aria-label="Campo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {fields.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {field?.options ? (
                <div role="group" aria-label={`Valor de ${field.label}`} className="flex flex-wrap gap-1.5">
                  {field.options.map((option) => (
                    <Button
                      key={option}
                      type="button"
                      size="sm"
                      variant={draft === option ? "default" : "outline"}
                      aria-pressed={draft === option}
                      onClick={() => setDraft(option)}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
              ) : (
                <Input
                  aria-label="Valor"
                  placeholder="Contém o texto"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
              )}
              <Button type="submit" disabled={!draft.trim()}>
                Aplicar filtro
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>
      {value.filters.length > 0 && (
        <ul aria-label="Filtros aplicados" className="flex flex-wrap items-center gap-1.5">
          {value.filters.map((filter) => {
            const label = fields.find((item) => item.id === filter.field)?.label ?? filter.field;
            return (
              <li key={filter.field}>
                <Badge variant="outline" className="h-7 gap-1 bg-card pr-1">
                  <span className="text-muted-foreground">{label}:</span> {filter.value}
                  <button
                    type="button"
                    aria-label={`Remover filtro ${label}`}
                    className="grid size-5 place-items-center rounded-full hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    onClick={() =>
                      onValueChange({ ...value, filters: value.filters.filter((item) => item.field !== filter.field) })
                    }
                  >
                    <XIcon className="size-3" />
                  </button>
                </Badge>
              </li>
            );
          })}
          <li>
            <Button variant="ghost" size="sm" onClick={() => onValueChange({ query: value.query, filters: [] })}>
              Limpar
            </Button>
          </li>
        </ul>
      )}
    </div>
  );
}
