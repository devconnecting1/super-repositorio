"use client";

import type { FormEvent } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSave } from "@/lib/use-save.client";
import { saveProfitSheet } from "@/server/profit-actions";

export function UploadForm({ hasSheet }: { readonly hasSheet: boolean }) {
  const { saving, run } = useSave();
  const action = hasSheet ? "Trocar planilha" : "Enviar planilha";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    run(
      () => saveProfitSheet(data),
      () => {
        form.reset();
        toast.success("Planilha salva.");
      },
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <Input
        type="file"
        name="planilha"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        required
        aria-label="Planilha em .xlsx"
        className="max-w-xs"
      />
      <Button type="submit" variant={hasSheet ? "outline" : "default"} disabled={saving}>
        {saving ? "Enviando..." : action}
      </Button>
    </form>
  );
}
