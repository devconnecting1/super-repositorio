"use client";

import { Textarea } from "@blocos/blocks-ui/components/textarea";
import { cn } from "cn";
import { useId, useLayoutEffect, useRef, useState, type ComponentProps } from "react";

export type ExpandingTextareaProps = Omit<ComponentProps<"textarea">, "value" | "defaultValue" | "ref"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Quantas linhas o campo pode mostrar antes de ganhar rolagem. */
  maxRows?: number;
};

export function ExpandingTextarea({
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  maxRows = 8,
  maxLength,
  rows = 2,
  className,
  ...props
}: ExpandingTextareaProps) {
  const [inner, setInner] = useState(defaultValue);
  const text = value ?? inner;
  const ref = useRef<HTMLTextAreaElement>(null);
  const counterId = useId();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    const style = getComputedStyle(element);
    const border = element.offsetHeight - element.clientHeight;
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const limit = (parseFloat(style.lineHeight) || 20) * maxRows + padding + border;
    element.style.height = `${Math.min(element.scrollHeight + border, limit)}px`;
  }, [text, maxRows]);

  return (
    <div className="flex w-full flex-col gap-1.5">
      <Textarea
        ref={ref}
        rows={rows}
        maxLength={maxLength}
        value={text}
        aria-describedby={maxLength ? counterId : undefined}
        className={cn("field-sizing-fixed min-h-0 resize-none bg-card", className)}
        onChange={(event) => {
          setInner(event.target.value);
          onValueChange?.(event.target.value);
          onChange?.(event);
        }}
        {...props}
      />
      {maxLength ? (
        <p id={counterId} className="text-right text-xs text-muted-foreground tabular-nums">
          {text.length} de {maxLength}
        </p>
      ) : null}
    </div>
  );
}
