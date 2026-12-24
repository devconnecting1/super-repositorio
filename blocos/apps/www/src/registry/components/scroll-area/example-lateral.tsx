"use client";

import { ScrollArea, ScrollBar } from "@blocos/blocks-ui/components/scroll-area";

const imoveis = ["Apto 302", "Casa 7", "Loja 2", "Sala 10", "Cobertura 1", "Galpão 4"];

export default function Example() {
  return (
    <ScrollArea className="w-full rounded-lg border bg-card">
      <ul className="flex w-max gap-3 p-3">
        {imoveis.map((imovel) => (
          <li key={imovel} className="flex h-24 w-32 items-end rounded-md bg-muted p-3 text-sm font-medium">
            {imovel}
          </li>
        ))}
      </ul>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
