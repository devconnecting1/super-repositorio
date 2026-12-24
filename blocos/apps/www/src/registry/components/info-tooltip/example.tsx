"use client";

import { InfoTooltip } from "./info-tooltip";

export default function Example() {
  return (
    <dl className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-sm">
      <div className="flex items-center justify-between gap-4">
        <dt className="flex items-center gap-1">
          Taxa de ocupação{" "}
          <InfoTooltip label="taxa de ocupação">Quantos dos seus imóveis estão alugados hoje.</InfoTooltip>
        </dt>
        <dd className="font-medium">92%</dd>
      </div>
      <div className="flex items-center justify-between gap-4">
        <dt className="flex items-center gap-1">
          Inadimplência <InfoTooltip label="inadimplência">Parte das cobranças vencidas e ainda não pagas.</InfoTooltip>
        </dt>
        <dd className="font-medium">4%</dd>
      </div>
    </dl>
  );
}
