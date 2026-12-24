"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { InfoIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";

const bannerVariants = cva("flex w-full items-center gap-3 border-b px-4 py-2.5 text-sm", {
  variants: {
    variant: {
      note: "bg-card",
      warning: "border-amber-600/30 bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100",
      danger: "border-destructive/30 bg-red-100 text-red-950 dark:bg-red-950 dark:text-red-100",
    },
  },
  defaultVariants: { variant: "note" },
});

export type BannerProps = VariantProps<typeof bannerVariants> & {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Quando informado, mostra o botão de fechar. Quem usa decide se lembra da escolha. */
  onDismiss?: () => void;
  className?: string;
};

export function Banner({ variant, title, description, action, onDismiss, className }: BannerProps) {
  const Icon = variant === "warning" || variant === "danger" ? TriangleAlertIcon : InfoIcon;

  return (
    <div role={variant === "danger" ? "alert" : "status"} className={cn(bannerVariants({ variant }), className)}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{title}</span>
        {description && <span className="opacity-80"> {description}</span>}
      </p>
      {action}
      {onDismiss && (
        <Button variant="ghost" size="icon-sm" aria-label="Fechar aviso" onClick={onDismiss}>
          <XIcon />
        </Button>
      )}
    </div>
  );
}
