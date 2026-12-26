"use client";

import type { FormEvent } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSave } from "@/lib/use-save.client";
import { saveProfitSheet } from "@/server/profit-actions";

export function UploadForm() {
  const { saving, run } = useSave();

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
      <Button type="submit" variant="outline" disabled={saving}>
        {saving ? "Enviando..." : "Trocar planilha"}
      </Button>
    </form>
  );
}
