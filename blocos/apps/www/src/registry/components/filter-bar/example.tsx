"use client";

import { useState } from "react";

import { FilterBar, type FilterValue } from "./filter-bar";

const clientes = [
  { nome: "Marina Duarte", cidade: "Nova Iguaçu", situacao: "Ativo" },
  { nome: "Rafael Nogueira", cidade: "Mesquita", situacao: "Ativo" },
  { nome: "Padaria Jatobá", cidade: "Nilópolis", situacao: "Parado" },
  { nome: "Clínica Aroeira", cidade: "Nova Iguaçu", situacao: "Parado" },
];

export default function Example() {
  const [filtro, setFiltro] = useState<FilterValue>({ query: "", filters: [{ field: "situacao", value: "Ativo" }] });
  const visiveis = clientes.filter(
    (cliente) =>
      cliente.nome.toLowerCase().includes(filtro.query.toLowerCase()) &&
      filtro.filters.every((item) =>
        String(cliente[item.field as keyof typeof cliente])
          .toLowerCase()
          .includes(item.value.toLowerCase()),
      ),
  );

  return (
    <div className="flex flex-col gap-3">
      <FilterBar
        searchPlaceholder="Buscar cliente"
        value={filtro}
        onValueChange={setFiltro}
        fields={[
          { id: "situacao", label: "Situação", options: ["Ativo", "Parado"] },
          { id: "cidade", label: "Cidade" },
        ]}
      />
      <ul className="divide-y rounded-lg border bg-card text-sm">
        {visiveis.map((cliente) => (
          <li key={cliente.nome} className="flex justify-between gap-4 px-3 py-2">
            <span>{cliente.nome}</span>
            <span className="text-muted-foreground">{cliente.cidade}</span>
          </li>
        ))}
        {visiveis.length === 0 && <li className="px-3 py-2 text-muted-foreground">Nenhum cliente com esse filtro.</li>}
      </ul>
    </div>
  );
}
