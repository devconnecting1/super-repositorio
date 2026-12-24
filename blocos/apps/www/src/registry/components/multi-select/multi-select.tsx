"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@blocos/blocks-ui/components/combobox";
import { cn } from "cn";
import { XIcon } from "lucide-react";

export type MultiSelectProps = {
  options: string[];
  label: string;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  emptyMessage?: string;
  name?: string;
  className?: string;
};

export function MultiSelect({
  options,
  label,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Adicionar",
  emptyMessage = "Nada encontrado.",
  name,
  className,
}: MultiSelectProps) {
  const anchor = useComboboxAnchor();

  return (
    <Combobox
      multiple
      autoHighlight
      items={options}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => onValueChange?.(next as string[])}
    >
      <ComboboxChips ref={anchor} className={cn("w-full bg-card", className)}>
        <ComboboxValue>
          {(selected: string[]) => (
            <>
              {selected.map((item) => (
                <ComboboxChip key={item} showRemove={false} className="pr-0.5">
                  {item}
                  <ComboboxPrimitive.ChipRemove
                    aria-label={`Remover ${item}`}
                    className="grid size-4 place-items-center rounded-sm opacity-60 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <XIcon aria-hidden="true" className="size-3" />
                  </ComboboxPrimitive.ChipRemove>
                </ComboboxChip>
              ))}
              <ComboboxChipsInput aria-label={label} placeholder={selected.length === 0 ? placeholder : ""} />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
