"use client";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@blocos/blocks-ui/components/chart";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

const recebido = [
  { mes: "Out", valor: 3200 },
  { mes: "Nov", valor: 4100 },
  { mes: "Dez", valor: 3900 },
  { mes: "Jan", valor: 4800 },
  { mes: "Fev", valor: 5600 },
];

const config = { valor: { label: "Recebido (R$)", color: "var(--primary)" } } satisfies ChartConfig;

export default function Example() {
  return (
    <ChartContainer config={config} className="h-48 w-full">
      <AreaChart accessibilityLayer data={recebido} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Area
          dataKey="valor"
          type="monotone"
          fill="var(--color-valor)"
          fillOpacity={0.15}
          stroke="var(--color-valor)"
        />
      </AreaChart>
    </ChartContainer>
  );
}
