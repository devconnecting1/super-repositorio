"use client";

import { Input } from "@blocos/blocks-ui/components/input";

import { CollapsibleCardSection } from "./collapsible-card-section";

export default function Example() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-col gap-2 p-4">
        <p className="text-sm font-medium">Dados da cobrança</p>
        <Input aria-label="Valor" defaultValue="R$ 1.800,00" />
      </div>
      <CollapsibleCardSection title="Opções avançadas" description="Multa e juros por atraso.">
        <div className="flex flex-col gap-2">
          <Input aria-label="Multa" placeholder="Multa (%)" />
          <Input aria-label="Juros ao mês" placeholder="Juros ao mês (%)" />
        </div>
      </CollapsibleCardSection>
    </div>
  );
}
