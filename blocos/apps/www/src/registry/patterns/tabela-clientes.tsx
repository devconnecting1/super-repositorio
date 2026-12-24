"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";
import { PlusIcon } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/registry/components/data-table/data-table";
import { PageHeader } from "@/registry/components/page-header/page-header";

type Cliente = { id: string; nome: string; interesse: string; situacao: string; contato: string };

const clientes: Cliente[] = [
  { id: "1", nome: "Marina Duarte", interesse: "Compra", situacao: "Visita marcada", contato: "2027-03-10" },
  { id: "2", nome: "Rafael Nunes", interesse: "Aluguel", situacao: "Proposta", contato: "2027-03-08" },
  { id: "3", nome: "Juliana Peçanha", interesse: "Venda", situacao: "Novo", contato: "2027-03-11" },
  { id: "4", nome: "Caio Ferraz", interesse: "Aluguel", situacao: "Novo", contato: "2027-03-01" },
  { id: "5", nome: "Priscila Amorim", interesse: "Compra", situacao: "Proposta", contato: "2027-02-27" },
  { id: "6", nome: "Diego Sampaio", interesse: "Compra", situacao: "Visita marcada", contato: "2027-03-09" },
];

const colunas: DataTableColumn<Cliente>[] = [
  { id: "nome", header: "Cliente", value: (c) => c.nome },
  { id: "interesse", header: "Interesse", value: (c) => c.interesse },
  {
    id: "situacao",
    header: "Situação",
    value: (c) => c.situacao,
    cell: (c) => <Badge variant={c.situacao === "Novo" ? "default" : "secondary"}>{c.situacao}</Badge>,
  },
  {
    id: "contato",
    header: "Último contato",
    align: "end",
    value: (c) => c.contato,
    cell: (c) => c.contato.split("-").reverse().join("/"),
  },
];

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-4">
      <PageHeader
        title="Clientes"
        description="6 cadastros"
        actions={
          <Button>
            <PlusIcon data-icon="inline-start" /> Novo cliente
          </Button>
        }
      />
      <DataTable
        label="Clientes"
        data={clientes}
        columns={colunas}
        getRowId={(c) => c.id}
        searchPlaceholder="Buscar por nome ou interesse"
        selectable
      />
    </div>
  );
}
