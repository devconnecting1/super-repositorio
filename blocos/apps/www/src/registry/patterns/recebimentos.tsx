"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@blocos/blocks-ui/components/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@blocos/blocks-ui/components/chart";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";

import { MetricCard } from "@/registry/components/metric-card/metric-card";

const meses = [
  { mes: "Out", recebido: 3200 },
  { mes: "Nov", recebido: 4100 },
  { mes: "Dez", recebido: 3900 },
  { mes: "Jan", recebido: 4800 },
  { mes: "Fev", recebido: 5600 },
  { mes: "Mar", recebido: 5998 },
];

const config = { recebido: { label: "Recebido (R$)", color: "var(--primary)" } } satisfies ChartConfig;

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Recebido em março" value="R$ 5.998" change={7.1} />
        <MetricCard label="Em aberto" value="R$ 1.249" change={-12} lowerIsBetter />
        <MetricCard label="Clientes pagando" value="18" change={5.9} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recebido por mês</CardTitle>
          <CardDescription>Últimos 6 meses</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={config} className="h-52 w-full">
            <BarChart accessibilityLayer data={meses}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="recebido" fill="var(--color-recebido)" radius={4} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
