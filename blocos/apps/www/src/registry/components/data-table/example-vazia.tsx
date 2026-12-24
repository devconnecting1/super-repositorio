"use client";

import { DataTable, type DataTableColumn } from "./data-table";

const colunas: DataTableColumn<{ id: string; nome: string }>[] = [
  { id: "nome", header: "Cliente", value: (cliente) => cliente.nome },
];

export default function Example() {
  return (
    <DataTable
      label="Clientes arquivados"
      data={[]}
      columns={colunas}
      getRowId={(cliente) => cliente.id}
      emptyMessage="Nenhum cliente arquivado."
    />
  );
}
