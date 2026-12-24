"use client";

import { DataInput } from "./data-input";

export default function Example() {
  return (
    <div className="flex flex-col gap-4">
      <DataInput label="Chave Pix" value="financeiro@ipe.example" />
      <DataInput label="Código de acesso" value="exemplo-1234-abcd" secret />
    </div>
  );
}
