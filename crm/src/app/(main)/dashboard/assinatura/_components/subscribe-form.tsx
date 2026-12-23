"use client";

import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSave } from "@/lib/use-save.client";
import { subscribe } from "@/server/billing-actions";

export function SubscribeForm({ company }: { company: string }) {
  const { saving, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    run(() => subscribe({ name: text("name"), document: text("document"), phone: text("phone") }));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup className="gap-3">
        <Field className="gap-1.5">
          <FieldLabel htmlFor="billing-name">Nome completo ou razão social</FieldLabel>
          <Input id="billing-name" name="name" defaultValue={company} required minLength={3} maxLength={120} />
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="billing-document">CPF ou CNPJ</FieldLabel>
          <Input id="billing-document" name="document" required autoComplete="off" maxLength={18} />
          <FieldDescription>Vai para o Asaas, que processa o pagamento. O SIGRA não guarda.</FieldDescription>
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="billing-phone">WhatsApp com DDD (opcional)</FieldLabel>
          <Input id="billing-phone" name="phone" type="tel" autoComplete="tel-national" maxLength={16} />
          <FieldDescription>Só para lembrar do vencimento.</FieldDescription>
        </Field>
      </FieldGroup>
      <p className="text-muted-foreground text-sm">
        A primeira fatura vence em 3 dias. Depois, uma por mês, e você escolhe como pagar cada uma.
      </p>
      <Button type="submit" disabled={saving} className="self-start">
        {saving ? "Criando..." : "Assinar"}
      </Button>
    </form>
  );
}
