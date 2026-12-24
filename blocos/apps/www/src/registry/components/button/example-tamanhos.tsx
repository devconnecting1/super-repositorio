"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { ArrowRightIcon, PlusIcon, TrashIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="xs">Muito pequeno</Button>
        <Button size="sm">Pequeno</Button>
        <Button>Normal</Button>
        <Button size="lg">Grande</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button>
          <PlusIcon data-icon="inline-start" /> Novo cliente
        </Button>
        <Button variant="outline">
          Continuar <ArrowRightIcon data-icon="inline-end" />
        </Button>
        <Button variant="outline" size="icon" aria-label="Excluir">
          <TrashIcon />
        </Button>
      </div>
    </div>
  );
}
