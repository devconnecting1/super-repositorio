"use client";

import { type FormEvent, useEffect, useState } from "react";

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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { createCharge, isKnownCustomer } from "@/server/cobranca-actions";

import type { Charge } from "./data";

/** Pede o que o Asaas precisa para o boleto. O CPF ou CNPJ não fica no SIGRA. */
export function BoletoDialog({ charge, onClose }: { charge: Charge | null; onClose: () => void }) {
  return (
    <Dialog open={charge !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {charge && <BoletoForm key={charge.id} charge={charge} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function BoletoForm({ charge, onClose }: { charge: Charge; onClose: () => void }) {
  const { saving, run } = useSave();
  // null enquanto procura se a pessoa já está cadastrada no Asaas.
  const [known, setKnown] = useState<boolean | null>(null);

  useEffect(() => {
    let current = true;
    isKnownCustomer(charge.id)
      .then((value) => current && setKnown(value))
      .catch(() => current && setKnown(false));
    return () => {
      current = false;
    };
  }, [charge.id]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const input = { chargeId: charge.id, document: text("document"), email: text("email"), phone: text("phone") };
    run(
      () => createCharge(input),
      () => {
        toast.success("Boleto criado.");
        onClose();
      },
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Gerar Pix e boleto</DialogTitle>
        <DialogDescription>
          {charge.person}, {formatCurrency(charge.value)}.
          {charge.dueInDays < 0 && " Como já venceu, o boleto sai com vencimento hoje."}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {known === null && <p className="text-muted-foreground text-sm">Procurando o cadastro...</p>}
        {known === true && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>Já tem cadastro no Asaas.</p>
            <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => setKnown(false)}>
              Usar outro CPF ou CNPJ
            </Button>
          </div>
        )}
        {known === false && (
          <FieldGroup className="gap-3">
            <Field className="gap-1.5">
              <FieldLabel htmlFor="boleto-document">CPF ou CNPJ de quem vai pagar</FieldLabel>
              <Input id="boleto-document" name="document" required autoComplete="off" maxLength={18} />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="boleto-email">E-mail (opcional)</FieldLabel>
              <Input id="boleto-email" name="email" type="email" autoComplete="off" maxLength={120} />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="boleto-phone">Celular com DDD (opcional)</FieldLabel>
              <Input
                id="boleto-phone"
                name="phone"
                type="tel"
                autoComplete="off"
                maxLength={16}
                defaultValue={charge.phone}
              />
            </Field>
          </FieldGroup>
        )}
        <DialogFooter>
          <Button type="submit" disabled={saving || known === null}>
            {saving ? "Gerando..." : "Gerar"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
