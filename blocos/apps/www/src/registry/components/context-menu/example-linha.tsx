"use client";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@blocos/blocks-ui/components/context-menu";

export default function Example() {
  return (
    <ul className="w-full divide-y rounded-lg border bg-card text-sm">
      {["Marina Duarte", "Rafael Nunes"].map((cliente) => (
        <li key={cliente}>
          <ContextMenu>
            <ContextMenuTrigger className="flex justify-between gap-3 px-4 py-3">
              <span className="font-medium">{cliente}</span>
              <span className="text-muted-foreground">botão direito</span>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-44">
              <ContextMenuItem>
                Abrir ficha <ContextMenuShortcut>Enter</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem>Marcar visita</ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem variant="destructive">Arquivar</ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        </li>
      ))}
    </ul>
  );
}
