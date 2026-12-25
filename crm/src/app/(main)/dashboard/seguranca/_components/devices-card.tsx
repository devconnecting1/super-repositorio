"use client";

import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldGroup } from "@/components/ui/field";
import { useAccount } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { signOutOthers } from "@/server/account-actions";

import { SettingsSection } from "../../_components/settings/settings-form";

export function DevicesCard() {
  const account = useAccount();
  const { saving, run } = useSave();
  if (!account) return null;

  function leave() {
    if (account?.presentation) return void toast.info("Na apresentação nada é salvo.");
    run(signOutOthers, () => toast.success("Os outros aparelhos foram desconectados."));
  }

  return (
    <SettingsSection title="Outros aparelhos" description="Entrou num computador ou celular que não é seu?">
      <FieldGroup>
        <Field orientation="responsive">
          <FieldContent>
            <FieldDescription>Encerre o acesso por lá. Neste aparelho você continua dentro.</FieldDescription>
          </FieldContent>
          <Button variant="outline" disabled={saving} onClick={leave}>
            <LogOut aria-hidden data-icon="inline-start" />
            {saving ? "Saindo..." : "Sair dos outros aparelhos"}
          </Button>
        </Field>
      </FieldGroup>
    </SettingsSection>
  );
}
