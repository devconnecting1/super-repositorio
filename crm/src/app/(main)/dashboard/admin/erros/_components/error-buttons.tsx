"use client";

import { useTransition } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useSave } from "@/lib/use-save.client";
import { sendTestError, setErrorResolved } from "@/server/error-actions";

export function ResolveButton({ id, resolved }: { readonly id: string; readonly resolved: boolean }) {
  const { saving, run } = useSave();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={saving}
      onClick={() => run(() => setErrorResolved({ id, resolved: !resolved }))}
    >
      {resolved ? "Reabrir" : "Marcar como resolvido"}
    </Button>
  );
}

export function TestButton() {
  const [sending, startTransition] = useTransition();

  function send() {
    startTransition(async () => {
      try {
        const result = await sendTestError();
        if (result.ok) toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  return (
    <Button size="sm" variant="outline" disabled={sending} onClick={send}>
      {sending ? "Enviando" : "Mandar um aviso de teste"}
    </Button>
  );
}
