"use client";

import { cn } from "cn";
import { Check, Circle } from "lucide-react";

import { PASSWORD_REQUIREMENTS, passwordStrength, STRENGTH_LABELS } from "@/lib/password";

/** Uma cor para cada nível, na ordem de STRENGTH_LABELS. */
const TONES = [
  { bar: "bg-destructive", text: "text-destructive" },
  { bar: "bg-orange-500", text: "text-orange-700 dark:text-orange-400" },
  { bar: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
  { bar: "bg-green-600", text: "text-green-700 dark:text-green-400" },
  { bar: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400" },
];

/** Barra de força e lista do que falta, abaixo do campo de senha nova. */
export function PasswordStrength({
  id,
  password,
  personal,
  className,
}: {
  id: string;
  password: string;
  /** Nome, empresa e começo do e-mail: senha com eles é mais fácil de adivinhar. */
  personal?: string[];
  className?: string;
}) {
  const strength = passwordStrength(password, personal);
  const tone = strength ? TONES[strength.level] : null;

  return (
    <div id={id} className={cn("flex flex-col gap-1.5 text-xs", className)}>
      <div aria-hidden="true" className="flex gap-1">
        {STRENGTH_LABELS.map((label, index) => (
          <span
            key={label}
            className={cn("bg-muted h-1.5 flex-1 rounded-full", strength && index <= strength.level && tone?.bar)}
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
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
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
    </div>
  );
}
