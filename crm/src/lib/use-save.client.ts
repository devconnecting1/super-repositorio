"use client";

import { useTransition } from "react";

import { toast } from "sonner";

import type { SaveResult } from "@/server/data-actions";

/** Chama uma gravação no servidor, avisa quando falha e só segue quando deu certo. */
export function useSave() {
  const [saving, startTransition] = useTransition();

  function run(action: () => Promise<SaveResult>, onSaved?: () => void) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          if (result.warning) toast.warning(result.warning);
          onSaved?.();
        } else toast.error(result.error);
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  return { saving, run };
}
