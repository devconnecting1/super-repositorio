"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@blocos/blocks-ui/components/tabs";

const abas = [
  { valor: "abertas", nome: "Em aberto", total: 4 },
  { valor: "vencidas", nome: "Vencidas", total: 1 },
  { valor: "pagas", nome: "Pagas", total: 12 },
];

export default function Example() {
  return (
    <Tabs defaultValue="abertas" className="w-full">
      <TabsList variant="line" className="max-w-full overflow-x-auto">
        {abas.map((aba) => (
          <TabsTrigger key={aba.valor} value={aba.valor}>
            {aba.nome} <Badge variant="secondary">{aba.total}</Badge>
          </TabsTrigger>
        ))}
      </TabsList>
      {abas.map((aba) => (
        <TabsContent key={aba.valor} value={aba.valor} className="rounded-lg border bg-card p-4 text-sm">
          {aba.total} cobranças {aba.nome.toLowerCase()}.
        </TabsContent>
      ))}
    </Tabs>
  );
}
