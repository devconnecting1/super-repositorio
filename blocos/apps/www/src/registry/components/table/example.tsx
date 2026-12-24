import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@blocos/blocks-ui/components/table";

export default function Example() {
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Cliente</TableHead>
            <TableHead>Vencimento</TableHead>
            <TableHead className="text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[
            ["Marina Duarte", "05/03", "R$ 320,00"],
            ["Padaria Jatobá", "10/03", "R$ 1.150,00"],
            ["Clínica Aroeira", "15/03", "R$ 890,00"],
          ].map(([cliente, data, valor]) => (
            <TableRow key={cliente}>
              <TableCell className="font-medium">{cliente}</TableCell>
              <TableCell>{data}</TableCell>
              <TableCell className="text-right tabular-nums">{valor}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
