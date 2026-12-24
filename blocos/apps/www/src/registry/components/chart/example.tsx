"use client";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@blocos/blocks-ui/components/chart";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";

const atendimentos = [
  { mes: "Jul", whatsapp: 42, presencial: 18 },
  { mes: "Ago", whatsapp: 51, presencial: 22 },
  { mes: "Set", whatsapp: 47, presencial: 25 },
  { mes: "Out", whatsapp: 63, presencial: 19 },
  { mes: "Nov", whatsapp: 72, presencial: 28 },
  { mes: "Dez", whatsapp: 68, presencial: 31 },
];

const config = {
  whatsapp: { label: "WhatsApp", color: "var(--primary)" },
  presencial: { label: "Presencial", color: "var(--muted-foreground)" },
} satisfies ChartConfig;

export default function Example() {
  return (
    <ChartContainer config={config} className="h-56 w-full">
      <BarChart accessibilityLayer data={atendimentos}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="whatsapp" fill="var(--color-whatsapp)" radius={4} />
        <Bar dataKey="presencial" fill="var(--color-presencial)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
