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
import { Input } from "@blocos/blocks-ui/components/input";
import { useId, useState, type ReactElement } from "react";

export type TextConfirmDialogProps = {
  trigger: ReactElement;
  title: string;
  description: string;
  /** O texto que a pessoa precisa digitar para liberar o botão. */
  confirmText: string;
  confirmLabel?: string;
  onConfirm: () => void;
};

export function TextConfirmDialog({
  trigger,
  title,
  description,
  confirmText,
  confirmLabel = "Excluir",
  onConfirm,
}: TextConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const id = useId();
  const matches = typed.trim() === confirmText;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setTyped("");
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={false}>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            if (!matches) return;
            onConfirm();
            setOpen(false);
            setTyped("");
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-sm">
              Digite <strong className="select-all">{confirmText}</strong> para confirmar
            </label>
            <Input id={id} autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Voltar
            </Button>
            <Button type="submit" variant="destructive" disabled={!matches}>
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
