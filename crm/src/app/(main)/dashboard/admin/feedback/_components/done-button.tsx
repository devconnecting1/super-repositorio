"use client";

import { Button } from "@/components/ui/button";
import { useSave } from "@/lib/use-save.client";
import { setFeedbackDone } from "@/server/feedback-actions";

export function DoneButton({ id, done }: { readonly id: string; readonly done: boolean }) {
  const { saving, run } = useSave();

  return (
    <Button size="sm" variant="ghost" disabled={saving} onClick={() => run(() => setFeedbackDone({ id, done: !done }))}>
      {done ? "Reabrir" : "Marcar como resolvido"}
    </Button>
  );
}
