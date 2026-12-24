"use client";

import { Skeleton } from "@blocos/blocks-ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@blocos/blocks-ui/components/table";

const cabecalho = (
  <TableHeader>
    <TableRow>
      <TableHead>Cliente</TableHead>
      <TableHead>Cidade</TableHead>
      <TableHead className="text-right">Visitas</TableHead>
    </TableRow>
  </TableHeader>
);

export default function Example() {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border bg-card">
        <Table aria-busy="true" aria-label="Clientes carregando">
          {cabecalho}
          <TableBody>
            {[0, 1, 2].map((linha) => (
              <TableRow key={linha}>
                <TableCell>
                  <Skeleton className="h-4 w-32" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="ml-auto h-4 w-8" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="rounded-lg border bg-card">
        <Table aria-label="Clientes sem registros">
          {cabecalho}
          <TableBody>
            <TableRow>
              <TableCell colSpan={3} className="h-20 text-center text-muted-foreground">
                Nenhum cliente cadastrado ainda.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
