"use client";

import { RadioGroupStacked } from "./radio-group-stacked";

export default function Example() {
  return (
    <RadioGroupStacked
      label="Quem pode ver o imóvel"
      defaultValue="equipe"
      options={[
        { value: "eu", title: "Só eu", description: "Fica fora da lista dos outros." },
        { value: "equipe", title: "Minha equipe", description: "Todos os corretores veem e editam." },
        { value: "publico", title: "Qualquer pessoa com o link", description: "Para mandar ao cliente." },
      ]}
    />
  );
}
