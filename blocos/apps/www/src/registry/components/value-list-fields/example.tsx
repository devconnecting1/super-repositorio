"use client";

import { ValueListFields } from "./value-list-fields";

export default function Example() {
  return (
    <ValueListFields
      label="E-mail para cobrança"
      type="email"
      placeholder="nome@empresa.example"
      addLabel="Adicionar e-mail"
      defaultValue={["marina@ipe.example", "financeiro@ipe.example"]}
    />
  );
}
