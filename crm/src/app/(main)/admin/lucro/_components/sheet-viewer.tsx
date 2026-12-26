import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Cell, Sheet } from "@/lib/xlsx";

function cellText(cell: Cell) {
  if (typeof cell === "string") return cell;
  const digits = { minimumFractionDigits: cell.decimals, maximumFractionDigits: cell.decimals };
  if (cell.format === "brl")
    return cell.value.toLocaleString("pt-BR", { ...digits, style: "currency", currency: "BRL" });
  if (cell.format === "percent") return cell.value.toLocaleString("pt-BR", { ...digits, style: "percent" });
  return cell.value.toLocaleString("pt-BR", digits);
}

/** Uma aba como na planilha: a primeira linha e a primeira coluna ficam paradas ao rolar. */
function Grid({ sheet }: { readonly sheet: Sheet }) {
  const [header, ...rows] = sheet.rows;
  if (!header) return <p className="text-muted-foreground text-sm">Essa aba está vazia.</p>;
  // Aba só de anotações (uma coluna): o texto quebra em vez de alargar a tela.
  const notes = header.length === 1;

  return (
    <div className="bg-card max-h-[70dvh] overflow-auto rounded-lg border">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {header.map((cell, column) => (
              <th
                // biome-ignore lint/suspicious/noArrayIndexKey: a planilha não muda de lugar na tela
                key={column}
                scope="col"
                className="bg-muted sticky top-0 z-10 border-b px-3 py-2 text-left align-bottom font-medium first:left-0 first:z-20"
              >
                {cellText(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, line) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a planilha não muda de lugar na tela
            <tr key={line}>
              {row.map((cell, column) => {
                const numeric = typeof cell !== "string";
                const tone = numeric && cell.value < 0 ? "text-destructive" : "";
                const align = numeric ? "text-right whitespace-nowrap tabular-nums" : "";
                const wrap = notes ? "" : "first:bg-card first:sticky first:left-0 first:font-medium";
                return (
                  <td
                    // biome-ignore lint/suspicious/noArrayIndexKey: a planilha não muda de lugar na tela
                    key={column}
                    className={`border-b px-3 py-1.5 ${wrap} ${align} ${tone}`}
                  >
                    {cellText(cell)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SheetViewer({ sheets }: { readonly sheets: Sheet[] }) {
  return (
    <Tabs defaultValue="0">
      <div className="overflow-x-auto pb-1">
        <TabsList>
          {sheets.map((sheet, index) => (
            <TabsTrigger key={sheet.name} value={String(index)}>
              {sheet.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {sheets.map((sheet, index) => (
        <TabsContent key={sheet.name} value={String(index)}>
          <Grid sheet={sheet} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
