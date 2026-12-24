"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { PreferencesFields } from "../../_components/preferences-fields";

export function AppearanceCard() {
  // As escolhas ficam no navegador: até serem lidas, a tela não mostra as padrão como se fossem as dele.
  const ready = usePreferencesStore((state) => state.isSynced);

  return (
    <Card className="w-full max-w-md">
      <CardContent>{ready ? <PreferencesFields /> : <Skeleton className="h-96 w-full" />}</CardContent>
    </Card>
  );
}
