"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Input } from "@blocos/blocks-ui/components/input";
import { cn } from "cn";
import { PlusIcon, XIcon } from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";

export type ValueListFieldsProps = {
  label: string;
  defaultValue?: string[];
  onValueChange?: (values: string[]) => void;
  type?: ComponentProps<"input">["type"];
  placeholder?: string;
  addLabel?: string;
  minimumRows?: number;
  name?: string;
  className?: string;
};

export function ValueListFields({
  label,
  defaultValue = [""],
  onValueChange,
  type = "text",
  placeholder,
  addLabel = "Adicionar",
  minimumRows = 1,
  name,
  className,
}: ValueListFieldsProps) {
  const nextId = useRef(defaultValue.length);
  const [rows, setRows] = useState(() => defaultValue.map((value, id) => ({ id, value })));

  function update(next: typeof rows) {
    setRows(next);
    onValueChange?.(next.map((row) => row.value).filter(Boolean));
  }

  return (
    <div role="group" aria-label={label} className={cn("flex w-full flex-col gap-2", className)}>
      {rows.map((row, index) => (
        <div key={row.id} className="flex gap-2">
          <Input
            type={type}
            name={name ? `${name}.${index}` : undefined}
            aria-label={`${label} ${index + 1}`}
            placeholder={placeholder}
            value={row.value}
            className="bg-card"
            onChange={(event) =>
              update(rows.map((item) => (item.id === row.id ? { ...item, value: event.target.value } : item)))
            }
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remover ${label} ${index + 1}`}
            disabled={rows.length <= minimumRows}
            onClick={() => update(rows.filter((item) => item.id !== row.id))}
          >
            <XIcon />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start bg-card"
        onClick={() => update([...rows, { id: nextId.current++, value: "" }])}
      >
        <PlusIcon /> {addLabel}
      </Button>
    </div>
  );
}
