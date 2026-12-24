"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "cn";
import { Check, Circle, ShieldCheck } from "lucide-react";

import { PASSWORD_REQUIREMENTS, passwordStrength, STRENGTH_LABELS } from "@/lib/password";

/** Uma cor para cada nível, na ordem de STRENGTH_LABELS. */
const TONES = [
  { bar: "bg-destructive", text: "text-destructive" },
  { bar: "bg-orange-500", text: "text-orange-700 dark:text-orange-400" },
  { bar: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
  { bar: "bg-green-600", text: "text-green-700 dark:text-green-400" },
  { bar: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400" },
];

/**
 * Abre o quadro enquanto o campo da senha tem o foco. Ao sair, espera um instante antes de fechar: o quadro empurra o
 * que vem abaixo, e fechar na hora tiraria o botão de debaixo do dedo antes de o toque terminar.
 */
export function usePasswordBox() {
  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(closing.current), []);

  return {
    open,
    /** Vai no campo da senha; `also` mantém o onBlur do formulário. */
    field: (also?: () => void) => ({
      onFocus: () => {
        clearTimeout(closing.current);
        setOpen(true);
      },
      onBlur: () => {
        also?.();
        closing.current = setTimeout(() => setOpen(false), 250);
      },
    }),
  };
}

/** Quadro de segurança da senha nova: força, o que falta e por que isso importa. Fica no fluxo, sem cobrir nada. */
export function PasswordStrength({
  id,
  open,
  password,
  personal,
  className,
}: {
  id: string;
  open: boolean;
  password: string;
  /** Nome, empresa e começo do e-mail: senha com eles é mais fácil de adivinhar. */
  personal?: string[];
  className?: string;
}) {
  const strength = passwordStrength(password, personal);
  const tone = strength ? TONES[strength.level] : null;

  return (
    <div
      id={id}
      className={cn("bg-muted/40 flex-col gap-2 rounded-lg border p-3 text-xs", open ? "flex" : "hidden", className)}
    >
      <p className="flex items-center gap-1.5 text-sm font-medium">
        <ShieldCheck aria-hidden="true" className="size-4" />
        Segurança da senha
      </p>
      <div aria-hidden="true" className="flex gap-1">
        {STRENGTH_LABELS.map((label, index) => (
          <span
            key={label}
            className={cn(
              "bg-foreground/10 h-1.5 flex-1 rounded-full",
              strength && index <= strength.level && tone?.bar,
            )}
          />
        ))}
      </div>
      <p aria-live="polite">
        Força da senha:{" "}
        <strong className={cn("font-medium", tone?.text ?? "text-muted-foreground")}>
          {strength ? STRENGTH_LABELS[strength.level] : "digite para ver"}
        </strong>
        {strength?.tip && <span className="text-muted-foreground">. {strength.tip}</span>}
      </p>
      <ul className="flex flex-wrap gap-x-2.5 gap-y-1">
        {PASSWORD_REQUIREMENTS.map((item) => {
          const done = item.test(password);
          return (
            <li
              key={item.id}
              className={cn("flex items-center gap-1", done ? "text-foreground" : "text-muted-foreground")}
            >
              {done ? (
                <Check aria-hidden="true" className="size-3 text-green-600 dark:text-green-400" />
              ) : (
                <Circle aria-hidden="true" className="size-3" />
              )}
              {item.label}
              <span className="sr-only">{done ? ": pronto" : ": falta"}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-muted-foreground text-pretty">
        Quanto mais longa e menos previsível, mais difícil de descobrir. Use uma senha só para o SIGRA e não mande para
        ninguém.
      </p>
    </div>
  );
}
