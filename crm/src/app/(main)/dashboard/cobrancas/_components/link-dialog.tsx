"use client";

import type { FormEvent } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { createCharge } from "@/server/cobranca-actions";

import type { Charge } from "./data";

/** O link de pagamento (boleto ou cartão) de uma cobrança. */
export function LinkDialog({ charge, onClose }: { charge: Charge | null; onClose: () => void }) {
  return (
    <Dialog open={charge !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {charge && <LinkForm key={charge.id} charge={charge} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function LinkForm({ charge, onClose }: { charge: Charge; onClose: () => void }) {
  const { saving, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    run(
      () => createCharge({ chargeId: charge.id, email }),
      () => {
        toast.success("Link de pagamento criado.");
        onClose();
      },
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Gerar link de pagamento</DialogTitle>
        <DialogDescription>
          {charge.person}, {formatCurrency(charge.value)}.
          {charge.dueInDays < 0 && " Como já venceu, o link sai com vencimento hoje."}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <FieldGroup className="gap-3">
          <Field className="gap-1.5">
            <FieldLabel htmlFor="link-email">E-mail de quem vai pagar (opcional)</FieldLabel>
            <Input id="link-email" name="email" type="email" autoComplete="off" maxLength={120} />
            <FieldDescription>
              Com e-mail, a Stripe manda o link. Sem ele, mande pelo botão do WhatsApp.
            </FieldDescription>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button type="submit" disabled={saving}>
            {saving ? "Gerando..." : "Gerar link"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
