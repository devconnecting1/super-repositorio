"use client";

import { Button } from "@/components/ui/button";
import { leaveAdminView } from "@/lib/leave-admin-view.client";

/**
 * Aviso fixo da visão de administrador, para ninguém confundir com o que o cliente vê.
 * Fica abaixo de janelas, painéis e menus: o fundo deles também cobre o aviso.
 */
export function AdminBar() {
  return (
    <div className="bg-primary text-primary-foreground sticky top-0 z-40 flex h-10 shrink-0 items-center gap-2 px-4 text-sm lg:px-6">
      <p role="status" className="min-w-0 flex-1 truncate">
        <span className="font-medium">Visão de administrador</span>
        <span className="hidden sm:inline">: o cliente não vê todas estas telas</span>
      </p>
      <Button size="sm" variant="secondary" onClick={leaveAdminView}>
        Sair da visão
      </Button>
    </div>
  );
}
