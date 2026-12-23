"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "cn";

import { Card, CardAction, CardContent, CardDescription, CardHeader } from "@blocos/blocks-ui/components/card";

export type AvailabilityStatus = "operational" | "degraded" | "outage" | "maintenance" | "unknown";

export type Chart03Props = ComponentProps<typeof Card> & {
  /** Percentuais diários de disponibilidade, do mais antigo ao mais recente. Use null em dias sem medição. */
  days: readonly (number | null)[];
  /** Situação atual do serviço, independente dos incidentes passados. */
  status?: AvailabilityStatus;
  periodLabel?: string;
  onDaySelect?: (uptime: number | null, index: number) => void;
};

const statuses = {
  operational: { label: "Operacional", color: "bg-green-500" },
  degraded: { label: "Instável", color: "bg-amber-500" },
  outage: { label: "Fora do ar", color: "bg-red-500" },
  maintenance: { label: "Manutenção", color: "bg-blue-500" },
  unknown: { label: "Desconhecido", color: "bg-muted-foreground" },
} satisfies Record<AvailabilityStatus, { label: string; color: string }>;

function normalizeUptime(value: number | null) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

function formatPercent(value: number) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function daySummary(uptime: number | null) {
  if (uptime === null) return "Sem medições disponíveis.";
  return uptime === 100 ? "Nenhum incidente registrado." : `${formatPercent(uptime)}% de disponibilidade.`;
}

export function Chart03({
  days,
  status = "operational",
  periodLabel = days.length === 1 ? "no último dia" : `nos últimos ${days.length} dias`,
  onDaySelect,
  ...props
}: Chart03Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const values = days.map(normalizeUptime);
  const activeIndex = selectedIndex !== null && selectedIndex < values.length ? selectedIndex : values.length - 1;
  const measurements = values.filter((value) => value !== null);
  const availability = measurements.length
    ? measurements.reduce((total, value) => total + value, 0) / measurements.length
    : null;
  const currentStatus = statuses[status] ?? statuses.unknown;

  function dayLabel(index: number) {
    const daysAgo = days.length - index - 1;
    return daysAgo === 0 ? "Hoje" : `Há ${daysAgo} ${daysAgo === 1 ? "dia" : "dias"}`;
  }

  function selectDay(index: number) {
    setSelectedIndex(index);
    onDaySelect?.(values[index] ?? null, index);
  }

  return (
    <Card {...props}>
      <CardHeader className="items-center">
        <CardDescription>Disponibilidade da API</CardDescription>
        <CardAction className="row-span-1 self-center">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", currentStatus.color)} />
            {currentStatus.label}
          </span>
        </CardAction>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="text-3xl leading-none tracking-tight tabular-nums">
            {availability === null ? "Sem dados" : `${formatPercent(availability)}%`}
          </div>
          <p className="text-xs text-muted-foreground">Disponibilidade {periodLabel}</p>
        </div>
        {days.length > 0 ? (
          <div className="flex flex-col gap-2">
            <div
              role="group"
              aria-label="Histórico diário de disponibilidade da API"
              className="flex h-9"
              style={{ gap: `min(0.25rem, ${100 / (days.length * 3)}%)` }}
            >
              {values.map((uptime, index) => {
                const label = `${dayLabel(index)}: ${daySummary(uptime)}`;
                return (
                  <button
                    key={index}
                    type="button"
                    aria-label={label}
                    aria-pressed={index === activeIndex}
                    title={label}
                    onClick={() => selectDay(index)}
                    className={cn(
                      "min-w-0 flex-1 rounded-xs transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      index === activeIndex ? "opacity-100" : "opacity-60",
                      uptime === null
                        ? "bg-muted-foreground/25"
                        : uptime === 100
                          ? "bg-green-500"
                          : uptime === 0
                            ? "bg-red-500"
                            : "bg-amber-500",
                    )}
                  />
                );
              })}
            </div>
            <div className="flex justify-between gap-3 text-xs wrap-break-word text-muted-foreground">
              <span>{dayLabel(0)}</span>
              {days.length > 1 && <span>Hoje</span>}
            </div>
          </div>
        ) : null}
        <p role="status" aria-live="polite" className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
          {activeIndex >= 0
            ? `${dayLabel(activeIndex)} · ${daySummary(values[activeIndex] ?? null)}`
            : "Ainda não há histórico de disponibilidade."}
          {measurements.length > 0 && measurements.length < days.length && (
            <span className="block">
              {measurements.length} de {days.length} dias medidos.
            </span>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
