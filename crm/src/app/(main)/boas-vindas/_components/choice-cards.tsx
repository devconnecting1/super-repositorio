import type { LucideIcon } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface Option {
  id: string;
  name: string;
  hint?: string;
  icon?: LucideIcon;
}

function OptionText({ option, compact }: { option: Option; compact?: boolean }) {
  const Icon = option.icon;
  return (
    <FieldContent>
      <FieldTitle>
        {Icon && <Icon aria-hidden className="text-muted-foreground size-4 shrink-0" />}
        {option.name}
      </FieldTitle>
      {option.hint && (
        <FieldDescription className={compact ? "hidden sm:block" : undefined}>{option.hint}</FieldDescription>
      )}
    </FieldContent>
  );
}

export function SingleChoice({
  name,
  legend,
  description,
  options,
  value,
  onChange,
  compact,
}: {
  name: string;
  legend: string;
  description?: string;
  options: Option[];
  value: string | null;
  onChange: (value: string) => void;
  /** Duas colunas também no celular, sem a linha de apoio. Para listas longas. */
  compact?: boolean;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {description && <FieldDescription>{description}</FieldDescription>}
      <RadioGroup
        value={value ?? ""}
        onValueChange={onChange}
        className={compact ? "grid grid-cols-2 gap-2" : "grid gap-2 sm:grid-cols-2"}
      >
        {options.map((option) => (
          <FieldLabel key={option.id} htmlFor={`${name}-${option.id}`}>
            <Field orientation="horizontal">
              <OptionText option={option} compact={compact} />
              <RadioGroupItem value={option.id} id={`${name}-${option.id}`} />
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

export function MultiChoice({
  name,
  legend,
  options,
  values,
  onChange,
}: {
  name: string;
  legend: string;
  options: Option[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <FieldLabel key={option.id} htmlFor={`${name}-${option.id}`}>
            <Field orientation="horizontal">
              <OptionText option={option} />
              <Checkbox
                id={`${name}-${option.id}`}
                checked={values.includes(option.id)}
                onCheckedChange={(checked) =>
                  onChange(checked === true ? [...values, option.id] : values.filter((id) => id !== option.id))
                }
              />
            </Field>
          </FieldLabel>
        ))}
      </div>
    </FieldSet>
  );
}
