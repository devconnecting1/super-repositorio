"use client";

import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAccount } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { signOutOthers } from "@/server/account-actions";

export function DevicesCard() {
  const account = useAccount();
  const { saving, run } = useSave();
  if (!account) return null;

  function leave() {
    if (account?.presentation) return void toast.info("Na apresentação nada é salvo.");
    run(signOutOthers, () => toast.success("Os outros aparelhos foram desconectados."));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Outros aparelhos</CardTitle>
        <CardDescription>Entrou num computador ou celular que não é seu? Encerre o acesso por lá.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" disabled={saving} onClick={leave}>
          <LogOut aria-hidden data-icon="inline-start" />
          {saving ? "Saindo..." : "Sair dos outros aparelhos"}
        </Button>
      </CardContent>
    </Card>
  );
}
