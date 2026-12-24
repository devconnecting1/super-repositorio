"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@blocos/blocks-ui/components/table";
import { Tabs, TabsList, TabsTrigger } from "@blocos/blocks-ui/components/tabs";
import { useState } from "react";

const cobrancas = [
  { cliente: "Marina Duarte", vence: "05/03", situacao: "Paga", valor: 249.9 },
  { cliente: "Estúdio Ipê", vence: "02/03", situacao: "Vencida", valor: 499.9 },
  { cliente: "Café da Enseada", vence: "15/03", situacao: "Aberta", valor: 749.9 },
  { cliente: "Manacá Criativo", vence: "20/03", situacao: "Aberta", valor: 499.9 },
];

const filtros = ["Todas", "Aberta", "Vencida", "Paga"];
const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function Example() {
  const [filtro, setFiltro] = useState("Todas");
  const lista = cobrancas.filter((c) => filtro === "Todas" || c.situacao === filtro);

  return (
    <div className="flex w-full flex-col gap-3">
      <Tabs value={filtro} onValueChange={(valor) => setFiltro(String(valor))}>
        <TabsList aria-label="Situação da cobrança">
          {filtros.map((nome) => (
            <TabsTrigger key={nome} value={nome}>
              {nome}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table aria-label="Cobranças">
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Vence</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((c) => (
              <TableRow key={c.cliente}>
                <TableCell className="font-medium">{c.cliente}</TableCell>
                <TableCell className="tabular-nums">{c.vence}</TableCell>
                <TableCell>
                  <Badge variant={c.situacao === "Vencida" ? "destructive" : "secondary"}>{c.situacao}</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">{reais.format(c.valor)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3}>Total mostrado</TableCell>
              <TableCell className="text-right tabular-nums">
                {reais.format(lista.reduce((soma, c) => soma + c.valor, 0))}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </div>
  );
}
