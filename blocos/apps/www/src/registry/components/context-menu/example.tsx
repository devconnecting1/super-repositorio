"use client";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@blocos/blocks-ui/components/context-menu";

export default function Example() {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-32 w-full items-center justify-center rounded-lg border border-dashed bg-background text-sm text-muted-foreground">
        Clique com o botão direito aqui
      </ContextMenuTrigger>
      <ContextMenuContent className="w-44">
        <ContextMenuItem>Abrir</ContextMenuItem>
        <ContextMenuItem>Renomear</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive">Excluir</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
