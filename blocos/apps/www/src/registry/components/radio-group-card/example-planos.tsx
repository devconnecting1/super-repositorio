"use client";

import { RadioGroupCard } from "./radio-group-card";

export default function Example() {
  return (
    <RadioGroupCard
      label="Escolha o plano"
      name="plano"
      defaultValue="equipe"
      options={[
        { value: "solo", title: "1 pessoa", description: "R$ 249,90 por mês" },
        { value: "equipe", title: "Até 3 pessoas", description: "R$ 499,90 por mês" },
        { value: "escritorio", title: "Até 6 pessoas", description: "R$ 749,90 por mês" },
      ]}
    />
  );
}
