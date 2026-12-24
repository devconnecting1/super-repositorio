"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@blocos/blocks-ui/components/dialog";
import { cn } from "cn";
import { useState, type ReactElement, type ReactNode } from "react";

export type ConfirmationModalProps = {
  trigger: ReactElement;
  title: string;
  description: string;
  children?: ReactNode;
  variant?: "default" | "warning" | "destructive";
  confirmLabel?: string;
  cancelLabel?: string;
  /** Se devolver uma promessa, a janela espera ela terminar antes de fechar. */
  onConfirm: () => void | Promise<void>;
};

const confirmStyles = {
  default: "",
  warning: "bg-amber-600 text-white hover:bg-amber-700",
  destructive: "bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:hover:bg-destructive/90",
};

export function ConfirmationModal({
  trigger,
  title,
  description,
  children,
  variant = "default",
  confirmLabel = "Confirmar",
  cancelLabel = "Voltar",
  onConfirm,
}: ConfirmationModalProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setPending(true);
    setFailed(false);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        setFailed(false);
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            Não deu certo. Tente de novo.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={() => setOpen(false)}>
            {cancelLabel}
          </Button>
          <Button disabled={pending} className={cn(confirmStyles[variant])} onClick={confirm}>
            {pending ? "Aguarde..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
