"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { useState } from "react";
import { DataTable, type DataTableColumn } from "./data-table";

type Cobranca = { id: string; cliente: string; vence: string; valor: number };

const inicio: Cobranca[] = [
  { id: "1042", cliente: "Marina Duarte", vence: "2027-03-05", valor: 249.9 },
  { id: "1043", cliente: "Estúdio Ipê", vence: "2027-03-02", valor: 499.9 },
  { id: "1044", cliente: "Café da Enseada", vence: "2027-03-15", valor: 749.9 },
];

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function Example() {
  const [cobrancas, setCobrancas] = useState(inicio);
  const colunas: DataTableColumn<Cobranca>[] = [
    { id: "cliente", header: "Cliente", value: (item) => item.cliente },
    {
      id: "vence",
      header: "Vence em",
      value: (item) => item.vence,
      cell: (item) => item.vence.split("-").reverse().join("/"),
    },
    {
      id: "valor",
      header: "Valor",
      align: "end",
      value: (item) => item.valor,
      cell: (item) => reais.format(item.valor),
    },
    {
      id: "acao",
      header: "Ação",
      sortable: false,
      align: "end",
      value: () => "",
      cell: (item) => (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Recebi: marcar como paga a cobrança de ${item.cliente}`}
          onClick={() => setCobrancas((atuais) => atuais.filter((outra) => outra.id !== item.id))}
        >
          Recebi
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      label="Cobranças em aberto"
      data={cobrancas}
      columns={colunas}
      getRowId={(item) => item.id}
      emptyMessage="Tudo recebido."
    />
  );
}
