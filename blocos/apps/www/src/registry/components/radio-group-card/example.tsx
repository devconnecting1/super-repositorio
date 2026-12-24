"use client";

import { RadioGroupCard } from "./radio-group-card";

export default function Example() {
  return (
    <RadioGroupCard
      label="Forma de pagamento"
      defaultValue="pix"
      options={[
        { value: "pix", title: "Pix", description: "Cai na hora.", detail: "5% de desconto" },
        { value: "boleto", title: "Boleto", description: "Compensa em até 2 dias úteis.", detail: "Sem taxa" },
        { value: "cartao", title: "Cartão", description: "Em até 6 vezes.", detail: "Sem juros" },
      ]}
    />
  );
}
