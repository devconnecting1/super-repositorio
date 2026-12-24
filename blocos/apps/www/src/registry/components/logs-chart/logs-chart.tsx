"use client";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@blocos/blocks-ui/components/chart";
import { cn } from "cn";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";

export type LogsPoint = { time: string; ok: number; warning: number; error: number };

const config = {
  ok: { label: "Sucesso", color: "oklch(0.7 0.13 160)" },
  warning: { label: "Aviso", color: "oklch(0.78 0.15 75)" },
  error: { label: "Erro", color: "oklch(0.62 0.2 27)" },
} satisfies ChartConfig;

export function LogsChart({ data, className }: { data: LogsPoint[]; className?: string }) {
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-56 w-full", className)}>
      <BarChart accessibilityLayer data={data} barCategoryGap={2}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="time" tickLine={false} axisLine={false} minTickGap={24} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="ok" stackId="total" fill="var(--color-ok)" isAnimationActive={false} />
        <Bar dataKey="warning" stackId="total" fill="var(--color-warning)" isAnimationActive={false} />
        <Bar
          dataKey="error"
          stackId="total"
          fill="var(--color-error)"
          radius={[2, 2, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}
