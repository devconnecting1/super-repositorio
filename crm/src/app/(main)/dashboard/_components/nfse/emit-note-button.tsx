"use client";

import { type FormEvent, useState } from "react";

import { ReceiptText } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isValidDocument } from "@/lib/nfse";
import { useSave } from "@/lib/use-save.client";
import { formatCurrency } from "@/lib/utils";
import { isKnownCustomer } from "@/server/cobranca-actions";
import { emitChargeNote } from "@/server/nfse-actions";

interface NoteCharge {
  id: string;
  person: string;
  description: string;
  value: number;
  paymentUrl?: string;
  paymentStatus?: "aberta" | "paga" | "estornada";
}

export function EmitNoteButton({ charge, demo }: { charge: NoteCharge; demo: boolean }) {
  const [open, setOpen] = useState(false);
  const [invalidDocument, setInvalidDocument] = useState(false);
  const { saving, run } = useSave();
  const field = (name: string) => `note-${name}-${charge.id}`;
  // Cobrança com boleto: o Asaas já sabe de quem é.
  const hasBoleto = Boolean(charge.paymentUrl) && charge.paymentStatus !== "estornada";
  // null enquanto procura se a pessoa já está cadastrada no Asaas.
  const [known, setKnown] = useState<boolean | null>(false);
  const askDocument = !hasBoleto && known === false;

  function toggle(value: boolean) {
    setOpen(value);
    setInvalidDocument(false);
    if (!value || demo || hasBoleto) return;
    setKnown(null);
    isKnownCustomer(charge.id)
      .then(setKnown)
      .catch(() => setKnown(false));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (demo) {
      toast.info("Na demonstração nenhuma nota é emitida.");
      setOpen(false);
      return;
    }
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const invalid = askDocument && !isValidDocument(text("document"));
    setInvalidDocument(invalid);
    if (invalid) return;

    run(
      () =>
        emitChargeNote({
          chargeId: charge.id,
          description: text("description") || charge.description,
          document: text("document"),
          email: text("email"),
          postalCode: text("postalCode"),
          addressNumber: text("addressNumber"),
        }),
      () => {
        toast.success("Nota pedida. Acompanhe em Notas fiscais.");
        setOpen(false);
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger asChild>
        <Button size="xs" variant="outline">
          <ReceiptText aria-hidden data-icon="inline-start" />
          Emitir nota
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Emitir nota fiscal de serviço</DialogTitle>
          <DialogDescription>
            {charge.person}, {formatCurrency(charge.value)}.{" "}
            {demo ? "Demonstração: nada é emitido." : "A nota vale como documento: confira antes de emitir."}
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            {known === null && <p className="text-muted-foreground text-sm">Procurando o cadastro...</p>}
            {known === true && !hasBoleto && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p>Já tem cadastro no Asaas.</p>
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => setKnown(false)}>
                  Usar outro CPF ou CNPJ
                </Button>
              </div>
            )}
            {askDocument && (
              <>
                <Field className="gap-1.5" data-invalid={invalidDocument}>
                  <FieldLabel htmlFor={field("document")}>CPF ou CNPJ de quem recebe a nota</FieldLabel>
                  <Input
                    id={field("document")}
                    name="document"
                    autoComplete="off"
                    maxLength={18}
                    aria-invalid={invalidDocument}
                  />
                  {invalidDocument && <FieldError>Esse número não confere.</FieldError>}
                  <FieldDescription>Vai para o Asaas, que emite a nota. O SIGRA não guarda.</FieldDescription>
                </Field>
                <Field className="gap-1.5">
                  <FieldLabel htmlFor={field("email")}>E-mail (opcional)</FieldLabel>
                  <Input id={field("email")} name="email" type="email" autoComplete="off" maxLength={120} />
                </Field>
                <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor={field("postal-code")}>CEP</FieldLabel>
                    <Input
                      id={field("postal-code")}
                      name="postalCode"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={9}
                    />
                  </Field>
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor={field("address-number")}>Número</FieldLabel>
                    <Input id={field("address-number")} name="addressNumber" autoComplete="off" maxLength={10} />
                  </Field>
                </div>
                <p className="text-muted-foreground text-xs">Algumas prefeituras exigem o endereço na nota.</p>
              </>
            )}
            <Field className="gap-1.5">
              <FieldLabel htmlFor={field("description")}>Serviço prestado</FieldLabel>
              <Input
                id={field("description")}
                name="description"
                defaultValue={charge.description}
                autoComplete="off"
                maxLength={500}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving || known === null}>
              {saving ? "Emitindo..." : "Emitir nota"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
