"use client";

import { usePathname } from "next/navigation";

import { useAccount } from "@/lib/account-context.client";
import { READY_SCREENS } from "@/lib/screens";

/** Para quem tem conta não confundir os exemplos das outras telas com os próprios dados. */
export function SampleNotice() {
  const pathname = usePathname();
  // Na apresentação o aviso fixo do topo já diz que tudo é exemplo.
  const presenting = useAccount()?.presentation;
  // Uma tela pronta vale também para o que abre dentro dela, como a ficha em Clientes.
  const ready = [...READY_SCREENS].some((url) => pathname === url || pathname.startsWith(`${url}/`));
  if (presenting || ready) return null;

  return (
    <p className="bg-muted/50 mb-4 rounded-lg border p-3 text-sm">
      Esta tela ainda mostra dados de exemplo, que não são da sua empresa.
    </p>
  );
}
