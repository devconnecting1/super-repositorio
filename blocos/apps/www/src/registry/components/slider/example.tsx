"use client";

import { Slider } from "@blocos/blocks-ui/components/slider";
import { useState } from "react";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default function Example() {
  const [faixa, setFaixa] = useState<readonly number[]>([1200, 3800]);
  return (
    <div className="flex flex-col gap-4">
      <p id="faixa-de-aluguel" className="text-sm">
        Aluguel de {moeda.format(faixa[0])} a {moeda.format(faixa[1])}
      </p>
      <Slider
        aria-labelledby="faixa-de-aluguel"
        min={500}
        max={6000}
        step={100}
        value={faixa}
        onValueChange={(value) => setFaixa(value as number[])}
      />
    </div>
  );
}
