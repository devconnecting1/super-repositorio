"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { SegmentId } from "@/data/segments";
import { lostReasons } from "@/lib/lost";

export interface LostValues {
  reason: string;
  detail: string;
  closeSteps: boolean;
}

/** Pergunta o motivo antes de tirar a pessoa do funil. */
export function LostDialog({
  name,
  segmentId,
  hasSteps,
  saving,
  demo,
  onOpenChange,
  onConfirm,
}: {
  name: string;
  segmentId: SegmentId;
  /** Há passos em aberto para concluir. */
  hasSteps: boolean;
  saving: boolean;
  demo: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (values: LostValues) => void;
}) {
  const [missing, setMissing] = useState(false);
  const [closeSteps, setCloseSteps] = useState(true);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reason = String(data.get("reason") ?? "");
    if (!reason) return setMissing(true);
    onConfirm({ reason, detail: String(data.get("detail") ?? "").trim(), closeSteps: hasSteps && closeSteps });
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{name} não fechou?</DialogTitle>
          <DialogDescription>
            Sai do funil e do resumo de hoje, sem apagar o cadastro. Dá para reabrir depois.
            {demo && " Na apresentação nada é salvo."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={missing}>
              <FieldLabel htmlFor="lost-reason">Motivo</FieldLabel>
              <NativeSelect
                id="lost-reason"
                name="reason"
                defaultValue=""
                aria-invalid={missing}
                onChange={() => setMissing(false)}
              >
                <NativeSelectOption value="" disabled>
                  Escolha
                </NativeSelectOption>
                {lostReasons(segmentId).map((reason) => (
                  <NativeSelectOption key={reason} value={reason}>
                    {reason}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {missing && <FieldError>Escolha o motivo.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="lost-detail">Detalhe (opcional)</FieldLabel>
              <Textarea id="lost-detail" name="detail" maxLength={500} rows={2} />
            </Field>
            {hasSteps && (
              <Field orientation="horizontal" className="gap-2">
                <Checkbox
                  id="lost-steps"
                  checked={closeSteps}
                  onCheckedChange={(checked) => setCloseSteps(checked === true)}
                />
                <FieldLabel htmlFor="lost-steps" className="font-normal">
                  Concluir os passos em aberto
                </FieldLabel>
              </Field>
            )}
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Marcar como não fechou"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
