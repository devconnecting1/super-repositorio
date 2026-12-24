"use client";

import { MetricCard } from "./metric-card";

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <MetricCard label="Cancelamentos no mês" value="2" change={-33.3} lowerIsBetter />
      <MetricCard label="Recebido hoje" value="R$ 0,00" loading />
    </div>
  );
}
