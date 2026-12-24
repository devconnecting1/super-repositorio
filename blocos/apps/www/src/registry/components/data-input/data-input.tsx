"use client";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@blocos/blocks-ui/components/input-group";
import { cn } from "cn";
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";

export type DataInputProps = {
  label: string;
  value: string;
  /** Esconde o valor até a pessoa pedir para ver. */
  secret?: boolean;
  className?: string;
};

export function DataInput({ label, value, secret = false, className }: DataInputProps) {
  const [visible, setVisible] = useState(!secret);
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const id = useId();

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <InputGroup className="bg-card">
        <InputGroupInput
          id={id}
          readOnly
          value={visible ? value : "•".repeat(Math.min(value.length, 24))}
          className="font-mono"
        />
        <InputGroupAddon align="inline-end">
          {secret && (
            <InputGroupButton
              size="icon-xs"
              aria-label={visible ? "Esconder" : "Mostrar"}
              aria-pressed={visible}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOffIcon /> : <EyeIcon />}
            </InputGroupButton>
          )}
          <InputGroupButton size="icon-xs" aria-label={`Copiar ${label}`} onClick={copy}>
            {status === "copied" ? <CheckIcon /> : <CopyIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p role="status" className="text-xs text-muted-foreground empty:hidden">
        {status === "copied" ? "Copiado." : status === "error" ? "Não foi possível copiar. Selecione o texto." : ""}
      </p>
    </div>
  );
}
