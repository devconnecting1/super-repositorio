"use client";

import type { FormEvent } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSave } from "@/lib/use-save.client";
import { setAgreedPrice } from "@/server/admin-billing-actions";

interface Props {
  companyId: string;
  name: string;
  agreed: number | null;
}

export function AgreedPriceForm({ companyId, name, agreed }: Props) {
  const { saving, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("value") ?? "");
    run(
      () => setAgreedPrice({ companyId, value }),
      () => toast.success("Valor combinado salvo."),
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full items-center gap-2">
      <Input
        name="value"
        inputMode="decimal"
        maxLength={20}
        defaultValue={agreed === null ? "" : agreed.toFixed(2).replace(".", ",")}
        placeholder="Valor combinado"
        aria-label={`Valor combinado com ${name}, em reais`}
        className="max-w-48"
      />
      <Button type="submit" size="sm" variant="outline" disabled={saving}>
        {saving ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
