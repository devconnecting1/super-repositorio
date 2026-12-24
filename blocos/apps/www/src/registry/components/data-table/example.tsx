"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { DataTable, type DataTableColumn } from "./data-table";

type Cliente = { id: string; nome: string; cidade: string; situacao: "Em dia" | "Atrasado"; mensalidade: number };

const clientes: Cliente[] = [
  { id: "1", nome: "Marina Duarte", cidade: "Nova Iguaçu", situacao: "Em dia", mensalidade: 249.9 },
  { id: "2", nome: "Estúdio Ipê", cidade: "Mesquita", situacao: "Atrasado", mensalidade: 499.9 },
  { id: "3", nome: "Rafael Nunes", cidade: "Nilópolis", situacao: "Em dia", mensalidade: 249.9 },
  { id: "4", nome: "Café da Enseada", cidade: "Rio de Janeiro", situacao: "Em dia", mensalidade: 749.9 },
  { id: "5", nome: "Juliana Peçanha", cidade: "Nova Iguaçu", situacao: "Atrasado", mensalidade: 249.9 },
  { id: "6", nome: "Manacá Criativo", cidade: "Duque de Caxias", situacao: "Em dia", mensalidade: 499.9 },
  { id: "7", nome: "Ótica Serrana", cidade: "Belford Roxo", situacao: "Em dia", mensalidade: 249.9 },
];

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const colunas: DataTableColumn<Cliente>[] = [
  { id: "nome", header: "Cliente", value: (cliente) => cliente.nome },
  { id: "cidade", header: "Cidade", value: (cliente) => cliente.cidade },
  {
    id: "situacao",
    header: "Situação",
    value: (cliente) => cliente.situacao,
    cell: (cliente) => (
      <Badge variant={cliente.situacao === "Atrasado" ? "destructive" : "secondary"}>{cliente.situacao}</Badge>
    ),
  },
  {
    id: "mensalidade",
    header: "Mensalidade",
    align: "end",
    value: (cliente) => cliente.mensalidade,
    cell: (cliente) => reais.format(cliente.mensalidade),
  },
];

export default function Example() {
  return (
    <DataTable
      label="Clientes"
      data={clientes}
      columns={colunas}
      getRowId={(cliente) => cliente.id}
      searchPlaceholder="Buscar cliente ou cidade"
      selectable
    />
  );
}
