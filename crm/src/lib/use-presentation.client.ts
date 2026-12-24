"use client";

import type { MouseEvent } from "react";

import { toast } from "sonner";

import { useAccount } from "@/lib/account-context.client";

/** No modo apresentação o WhatsApp não abre: nada sai de verdade, nem aparecem os contatos de quem apresenta. */
export function useWhatsAppGuard() {
  const presenting = useAccount()?.presentation;
  return (event: MouseEvent) => {
    if (!presenting) return;
    event.preventDefault();
    toast.info("No modo apresentação o WhatsApp não abre. No dia a dia, a mensagem abre pronta para enviar.");
  };
}
