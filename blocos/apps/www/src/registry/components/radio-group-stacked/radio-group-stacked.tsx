"use client";

import { RadioGroup, RadioGroupItem } from "@blocos/blocks-ui/components/radio-group";
import { cn } from "cn";
import type { ReactNode } from "react";

export type RadioStackedOption = {
  value: string;
  title: string;
  description?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupStackedProps = {
  options: RadioStackedOption[];
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  className?: string;
};

export function RadioGroupStacked({
  options,
  label,
  value,
  defaultValue,
  onValueChange,
  name,
  className,
}: RadioGroupStackedProps) {
  return (
    <RadioGroup
      aria-label={label}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => onValueChange?.(String(next))}
      className={cn("gap-0 divide-y overflow-hidden rounded-xl border bg-card", className)}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-start gap-3 p-4 text-sm has-data-checked:bg-muted has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50"
        >
          <RadioGroupItem value={option.value} disabled={option.disabled} className="mt-0.5" />
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{option.title}</span>
            {option.description && <span className="text-muted-foreground">{option.description}</span>}
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}
