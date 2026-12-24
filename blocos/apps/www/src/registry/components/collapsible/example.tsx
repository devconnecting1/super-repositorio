"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@blocos/blocks-ui/components/collapsible";

export default function Example() {
  return (
    <Collapsible className="flex flex-col gap-2 text-sm">
      <div className="flex items-center justify-between gap-4">
        <p className="font-medium">Pedido 1042</p>
        <CollapsibleTrigger render={<Button variant="outline" size="sm" />}>Ver itens</CollapsibleTrigger>
      </div>
      <CollapsibleContent className="rounded-lg border bg-card p-3 text-muted-foreground">
        2 pães de fermentação natural, 1 bolo de fubá e 6 sonhos.
      </CollapsibleContent>
    </Collapsible>
  );
}
