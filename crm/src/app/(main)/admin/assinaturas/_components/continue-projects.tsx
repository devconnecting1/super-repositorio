"use client";

import { Button } from "@/components/ui/button";
import { useSave } from "@/lib/use-save.client";
import { continueProjects } from "@/server/provision-actions";

export function ContinueProjects() {
  const { saving, run } = useSave();

  return (
    <Button size="sm" variant="outline" className="w-fit" disabled={saving} onClick={() => run(continueProjects)}>
      {saving ? "Continuando..." : "Continuar a criação"}
    </Button>
  );
}
