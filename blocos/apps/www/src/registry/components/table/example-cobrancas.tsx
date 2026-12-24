"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@blocos/blocks-ui/components/table";

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const cobrancas = [
  { numero: "1042", cliente: "Marina Duarte", situacao: "Paga", valor: 249.9 },
  { numero: "1043", cliente: "Estúdio Ipê", situacao: "Vencida", valor: 499.9 },
  { numero: "1044", cliente: "Café da Enseada", situacao: "Em aberto", valor: 749.9 },
];

export default function Example() {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableCaption className="mb-3">Cobranças de março</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Número</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Situação</TableHead>
            <TableHead className="text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cobrancas.map((cobranca) => (
            <TableRow key={cobranca.numero}>
              <TableCell className="tabular-nums">{cobranca.numero}</TableCell>
              <TableCell className="font-medium">{cobranca.cliente}</TableCell>
              <TableCell>
                <Badge variant={cobranca.situacao === "Vencida" ? "destructive" : "secondary"}>
                  {cobranca.situacao}
                </Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">{reais.format(cobranca.valor)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3}>Total</TableCell>
            <TableCell className="text-right tabular-nums">
              {reais.format(cobrancas.reduce((soma, cobranca) => soma + cobranca.valor, 0))}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
