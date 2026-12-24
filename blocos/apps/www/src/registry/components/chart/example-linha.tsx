"use client";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@blocos/blocks-ui/components/chart";
import { CartesianGrid, Line, LineChart, XAxis } from "recharts";

const visitas = [
  { semana: "1ª", visitas: 8 },
  { semana: "2ª", visitas: 12 },
  { semana: "3ª", visitas: 9 },
  { semana: "4ª", visitas: 15 },
];

const config = { visitas: { label: "Visitas", color: "var(--primary)" } } satisfies ChartConfig;

export default function Example() {
  return (
    <ChartContainer config={config} className="h-48 w-full">
      <LineChart accessibilityLayer data={visitas} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="semana" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line dataKey="visitas" type="monotone" stroke="var(--color-visitas)" strokeWidth={2} />
      </LineChart>
    </ChartContainer>
  );
}
