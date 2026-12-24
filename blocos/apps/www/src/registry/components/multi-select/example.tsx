"use client";

import { MultiSelect } from "./multi-select";

export default function Example() {
  return (
    <MultiSelect
      label="Etiquetas do cliente"
      placeholder="Adicionar etiqueta"
      defaultValue={["Comprador", "Prioridade"]}
      options={["Comprador", "Locatário", "Proprietário", "Prioridade", "Indicação", "Retornar ligação"]}
    />
  );
}
