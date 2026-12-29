"use client";

import type { FormEvent } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ServerLimits } from "@/lib/developer";
import { useSave } from "@/lib/use-save.client";
import { saveServerLimits } from "@/server/limit-actions";

const NUMBERS = [
  { name: "databaseMb", label: "Banco de dados (MB)", key: "database_mb" },
  { name: "storageGb", label: "Fotos e arquivos (GB)", key: "storage_gb" },
  { name: "egressGb", label: "Downloads por mês (GB)", key: "egress_gb" },
] as const;

export function ServerLimitsForm({ limits }: { limits: ServerLimits }) {
  const { saving, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "");
    run(
      () =>
        saveServerLimits({
          name: read("name"),
          databaseMb: read("databaseMb"),
          storageGb: read("storageGb"),
          egressGb: read("egressGb"),
        }),
      () => toast.success("Limites do servidor salvos."),
    );
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field>
              <FieldLabel htmlFor="server-name">Nome do servidor</FieldLabel>
              <Input id="server-name" name="name" defaultValue={limits.name} maxLength={60} required />
            </Field>
            {NUMBERS.map((field) => (
              <Field key={field.name}>
                <FieldLabel htmlFor={`server-${field.name}`}>{field.label}</FieldLabel>
                <Input
                  id={`server-${field.name}`}
                  name={field.name}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  defaultValue={limits[field.key]}
                  required
                />
              </Field>
            ))}
          </div>
          <Button type="submit" className="self-end" disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
