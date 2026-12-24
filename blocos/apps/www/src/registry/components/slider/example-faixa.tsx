"use client";

import { Slider } from "@blocos/blocks-ui/components/slider";
import { useId, useState } from "react";

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default function Example() {
  const id = useId();
  const [faixa, setFaixa] = useState<readonly number[]>([900, 2500]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between gap-3 text-sm">
        <span id={id}>Aluguel</span>
        <span className="tabular-nums">
          {reais.format(faixa[0] ?? 0)} a {reais.format(faixa[1] ?? 0)}
        </span>
      </div>
      <Slider
        aria-labelledby={id}
        value={faixa}
        onValueChange={(valor) => setFaixa(Array.isArray(valor) ? valor : [valor])}
        min={500}
        max={5000}
        step={100}
      />
    </div>
  );
}
