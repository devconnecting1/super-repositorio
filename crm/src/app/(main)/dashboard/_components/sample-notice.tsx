"use client";

import { useAccount } from "@/lib/account-context.client";
import { isAdminScreen } from "@/lib/admin-menu";
import { READY_SCREENS } from "@/lib/screens";
import { useScreenPath } from "@/lib/use-screen-path.client";

/** Para quem tem conta não confundir os exemplos das outras telas com os próprios dados. */
export function SampleNotice() {
  const pathname = useScreenPath();
  // Na apresentação o aviso fixo do topo já diz que tudo é exemplo.
  const presenting = useAccount()?.presentation;
  // Uma tela pronta vale também para o que abre dentro dela, como a ficha em Clientes.
  const ready = [...READY_SCREENS].some((url) => pathname === url || pathname.startsWith(`${url}/`));
  if (presenting || ready || isAdminScreen(pathname)) return null;

  return (
    <p className="bg-muted/50 mb-4 rounded-lg border p-3 text-sm">
      Esta tela ainda mostra dados de exemplo, que não são da sua empresa.
    </p>
  );
}
