"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Input } from "@blocos/blocks-ui/components/input";
import { cn } from "cn";
import { PlusIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

export type KeyValuePair = { key: string; value: string };

export type KeyValueFieldsProps = {
  defaultValue?: KeyValuePair[];
  onValueChange?: (pairs: KeyValuePair[]) => void;
  keyLabel?: string;
  valueLabel?: string;
  addLabel?: string;
  /** Prefixo dos nomes dos campos quando o conjunto vai dentro de um formulário. */
  name?: string;
  className?: string;
};

export function KeyValueFields({
  defaultValue = [{ key: "", value: "" }],
  onValueChange,
  keyLabel = "Nome",
  valueLabel = "Valor",
  addLabel = "Adicionar linha",
  name,
  className,
}: KeyValueFieldsProps) {
  const nextId = useRef(defaultValue.length);
  const [rows, setRows] = useState(() => defaultValue.map((pair, id) => ({ ...pair, id, touched: false })));

  function update(next: typeof rows) {
    setRows(next);
    // Linhas totalmente vazias são rascunho e não entram no resultado.
    onValueChange?.(next.filter((row) => row.key || row.value).map(({ key, value }) => ({ key, value })));
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {rows.map((row, index) => {
        const missingKey = row.touched && !row.key && Boolean(row.value);
        const missingValue = row.touched && Boolean(row.key) && !row.value;
        return (
          <div
            key={row.id}
            className="flex flex-col gap-1"
            onBlur={(event) => {
              if (event.currentTarget.contains(event.relatedTarget)) return;
              setRows((current) => current.map((item) => (item.id === row.id ? { ...item, touched: true } : item)));
            }}
          >
            <div className="flex gap-2">
              {(["key", "value"] as const).map((field) => (
                <Input
                  key={field}
                  name={name ? `${name}.${index}.${field}` : undefined}
                  aria-label={`${field === "key" ? keyLabel : valueLabel} da linha ${index + 1}`}
                  aria-invalid={field === "key" ? missingKey : missingValue}
                  placeholder={field === "key" ? keyLabel : valueLabel}
                  value={row[field]}
                  className="bg-card"
                  onChange={(event) =>
                    update(rows.map((item) => (item.id === row.id ? { ...item, [field]: event.target.value } : item)))
                  }
                />
              ))}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover linha ${index + 1}`}
                onClick={() => update(rows.filter((item) => item.id !== row.id))}
              >
                <XIcon />
              </Button>
            </div>
            {(missingKey || missingValue) && (
              <p role="alert" className="text-xs text-destructive">
                Preencha o campo {(missingKey ? keyLabel : valueLabel).toLowerCase()}.
              </p>
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start bg-card"
        onClick={() => update([...rows, { key: "", value: "", id: nextId.current++, touched: false }])}
      >
        <PlusIcon /> {addLabel}
      </Button>
    </div>
  );
}
