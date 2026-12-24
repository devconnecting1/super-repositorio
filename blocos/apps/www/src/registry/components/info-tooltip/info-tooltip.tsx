"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@blocos/blocks-ui/components/popover";
import { cn } from "cn";
import { InfoIcon } from "lucide-react";
import type { ReactNode } from "react";

export type InfoTooltipProps = {
  /** Sobre o que é a explicação, para o leitor de tela. */
  label: string;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
};

export function InfoTooltip({ label, children, side = "top", className }: InfoTooltipProps) {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        aria-label={`O que é ${label}`}
        className={cn(
          "inline-grid size-5 place-items-center rounded-full align-middle text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
          className,
        )}
      >
        <InfoIcon aria-hidden="true" className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent side={side} className="w-60 text-sm">
        {children}
      </PopoverContent>
    </Popover>
  );
}
