"use client";

import { Copy, Pin } from "lucide-react";

import { RadialMenu } from "@/components/ui/radial-menu";

const items = [
  { id: 1, label: "Copiar", icon: Copy },
  { id: 2, label: "Fixar", icon: Pin },
];

export function Example() {
  return (
    <RadialMenu
      menuItems={items}
      onSelect={(item) => {
        console.log(item.label);
      }}
    >
      <div className="p-12">Clique com o botão direito ou segure aqui</div>
    </RadialMenu>
  );
}
