"use client";

import { RadioGroup, RadioGroupItem } from "@blocos/blocks-ui/components/radio-group";
import { cn } from "cn";
import type { ReactNode } from "react";

export type RadioCardOption = {
  value: string;
  title: string;
  description?: ReactNode;
  /** Informação curta no rodapé do cartão, como um preço. */
  detail?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupCardProps = {
  options: RadioCardOption[];
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  className?: string;
};

export function RadioGroupCard({
  options,
  label,
  value,
  defaultValue,
  onValueChange,
  name,
  className,
}: RadioGroupCardProps) {
  return (
    <div className="@container w-full">
      <RadioGroup
        aria-label={label}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(String(next))}
        className={cn("grid gap-3 @md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]", className)}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer flex-col gap-2 rounded-xl border bg-card p-4 text-sm has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50"
          >
            <span className="flex items-center justify-between gap-2 font-medium">
              {option.title}
              <RadioGroupItem value={option.value} disabled={option.disabled} />
            </span>
            {option.description && <span className="text-muted-foreground">{option.description}</span>}
            {option.detail && <span className="mt-auto pt-2 text-base font-medium">{option.detail}</span>}
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}
