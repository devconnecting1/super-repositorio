"use client";

import { Copy, Scissors, ClipboardPaste, Trash2, Star, Pin } from "lucide-react";

import { RadialMenu } from "@/components/ui/radial-menu";

const MENU_ITEMS = [
  { id: 1, label: "Copiar", icon: Copy },
  { id: 2, label: "Recortar", icon: Scissors },
  { id: 3, label: "Colar", icon: ClipboardPaste },
  { id: 4, label: "Favoritar", icon: Star },
  { id: 5, label: "Fixar", icon: Pin },
  { id: 6, label: "Excluir", icon: Trash2 },
];

export const RadialMenuDemo = () => (
  <RadialMenu
    menuItems={MENU_ITEMS}
    onSelect={(item) => {
      console.log(item);
      // execute sua ação aqui
    }}
  >
    <div className="flex size-[min(20rem,100cqmin)] items-center justify-center rounded-lg border-2 border-dashed border-neutral-200 text-center text-sm text-neutral-600 in-data-popup-open:text-transparent">
      <span className="pointer-coarse:hidden">Clique com o botão direito</span>
      <span className="hidden pointer-coarse:block">Toque e segure para abrir</span>
    </div>
  </RadialMenu>
);
