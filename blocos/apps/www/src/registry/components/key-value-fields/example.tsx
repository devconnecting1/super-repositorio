"use client";

import { KeyValueFields } from "./key-value-fields";

export default function Example() {
  return (
    <KeyValueFields
      keyLabel="Campo"
      valueLabel="Conteúdo"
      addLabel="Adicionar campo"
      defaultValue={[
        { key: "Bairro", value: "Centro" },
        { key: "Vagas", value: "2" },
      ]}
    />
  );
}
