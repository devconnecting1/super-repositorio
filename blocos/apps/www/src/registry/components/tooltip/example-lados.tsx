"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@blocos/blocks-ui/components/tooltip";

const lados = [
  { lado: "top", nome: "Em cima" },
  { lado: "right", nome: "À direita" },
  { lado: "bottom", nome: "Embaixo" },
  { lado: "left", nome: "À esquerda" },
] as const;

export default function Example() {
  return (
    <TooltipProvider>
      <div className="flex flex-wrap justify-center gap-2">
        {lados.map(({ lado, nome }) => (
          <Tooltip key={lado}>
            <TooltipTrigger render={<Button variant="outline" />}>{nome}</TooltipTrigger>
            <TooltipContent side={lado}>Atalho: Ctrl K</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
