"use client";

import { Suspense } from "react";
import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@blocos/blocks-ui/components/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@blocos/blocks-ui/components/chart";
import { Empty, EmptyDescription } from "@blocos/blocks-ui/components/empty";

export type StorageCategory = {
  label: string;
  /** Armazenamento usado, em GB. */
  used: number;
};

export type StorageUsage = {
  /** Capacidade total, em GB. */
  capacity: number;
  categories: StorageCategory[];
};

export type Chart08Props = {
  data: StorageUsage;
};

const colors = [
  "var(--color-red-500)",
  "var(--color-orange-400)",
  "var(--color-yellow-400)",
  "var(--color-green-500)",
  "var(--color-sky-500)",
  "var(--color-gray-500)",
];
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function formatStorage(gigabytes: number) {
  return gigabytes >= 1000 ? `${number.format(gigabytes / 1000)} TB` : `${number.format(gigabytes)} GB`;
}

export function Chart08({ data }: Chart08Props) {
  const categories = data.categories
    .filter((category) => Number.isFinite(category.used) && category.used >= 0)
    .map((category, index) => ({
      ...category,
      key: `category${index}`,
      color: colors[index % colors.length],
    }));
  const visibleCategories = categories.filter((category) => category.used > 0);
  const used = categories.reduce((total, category) => total + category.used, 0);
  const validCapacity = Number.isFinite(data.capacity) && data.capacity > 0 && Number.isFinite(used);
  const available = Math.max(0, data.capacity - used);
  const config: ChartConfig = {
    ...Object.fromEntries(
      categories.map((category) => [category.key, { label: category.label, color: category.color }]),
    ),
    available: { label: "Disponível", color: "var(--muted)" },
  };
  const chartData = [
    {
      name: "Armazenamento",
      ...Object.fromEntries(categories.map((category) => [category.key, category.used])),
      available,
    },
  ];

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Armazenamento</CardTitle>
        {validCapacity && (
          <CardAction>
            <CardDescription className="tabular-nums">
              {formatStorage(used)} de {formatStorage(data.capacity)} usados
            </CardDescription>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-3">
        {validCapacity ? (
          <>
            <Suspense fallback={<div className="aspect-auto h-9 w-full" />}>
              <ChartContainer
                config={config}
                className="aspect-auto h-9 w-full"
                initialDimension={{ width: 640, height: 36 }}
              >
                <BarChart
                  accessibilityLayer
                  aria-label={`${formatStorage(used)} usados de ${formatStorage(data.capacity)} de armazenamento`}
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                  barSize={36}
                >
                  <XAxis type="number" domain={[0, Math.max(data.capacity, used)]} hide />
                  <YAxis dataKey="name" type="category" hide />
                  <ChartTooltip
                    shared={false}
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        hideLabel
                        formatter={(value, name, item) => (
                          <div className="flex min-w-36 items-center justify-between gap-4">
                            <span className="flex items-center gap-2 text-muted-foreground">
                              <span
                                aria-hidden="true"
                                className="size-2.5 shrink-0 rounded-xs"
                                style={{ backgroundColor: item.color }}
                              />
                              {config[String(name)]?.label ?? name}
                            </span>
                            <span className="font-mono font-medium tabular-nums">{formatStorage(Number(value))}</span>
                          </div>
                        )}
                      />
                    }
                  />
                  {visibleCategories.map((category, index) => {
                    const leftRadius = index === 0 ? 4 : 0;
                    const rightRadius = index === visibleCategories.length - 1 && available === 0 ? 4 : 0;
                    return (
                      <Bar
                        key={category.key}
                        dataKey={category.key}
                        stackId="storage"
                        fill={`var(--color-${category.key})`}
                        stroke="var(--card)"
                        strokeWidth={1}
                        radius={[leftRadius, rightRadius, rightRadius, leftRadius]}
                        isAnimationActive={false}
                      />
                    );
                  })}
                  {available > 0 && (
                    <Bar
                      dataKey="available"
                      stackId="storage"
                      fill="var(--color-available)"
                      stroke="var(--card)"
                      strokeWidth={1}
                      radius={visibleCategories.length ? [0, 4, 4, 0] : 4}
                      isAnimationActive={false}
                    >
                      <LabelList
                        dataKey="available"
                        content={({ viewBox }) => {
                          if (!viewBox || !("width" in viewBox)) return null;
                          const { x, y, width, height } = viewBox;
                          const label = formatStorage(available);
                          if (
                            typeof x !== "number" ||
                            typeof y !== "number" ||
                            typeof width !== "number" ||
                            typeof height !== "number" ||
                            width < label.length * 8 + 16
                          )
                            return null;
                          return (
                            <text
                              x={x + width / 2}
                              y={y + height / 2}
                              textAnchor="middle"
                              dominantBaseline="central"
                              className="pointer-events-none fill-foreground text-xs font-medium tabular-nums"
                            >
                              {label}
                            </text>
                          );
                        }}
                      />
                    </Bar>
                  )}
                </BarChart>
              </ChartContainer>
            </Suspense>
            {categories.length ? (
              <ul aria-label="Categorias de armazenamento" className="flex flex-wrap gap-x-5 gap-y-2">
                {categories.map((category) => (
                  <li key={category.key} className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="wrap-anywhere">{category.label}</span>
                    <span className="sr-only">: {formatStorage(category.used)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                <EmptyDescription>Nenhum arquivo armazenado ainda.</EmptyDescription>
              </Empty>
            )}
            {used > data.capacity && (
              <p className="text-sm text-muted-foreground">{formatStorage(used - data.capacity)} acima da capacidade</p>
            )}
          </>
        ) : (
          <Empty>
            <EmptyDescription>Nenhuma capacidade de armazenamento disponível.</EmptyDescription>
          </Empty>
        )}
      </CardContent>
    </Card>
  );
}
