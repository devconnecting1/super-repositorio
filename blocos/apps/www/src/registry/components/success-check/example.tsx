"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { useState } from "react";

import { SuccessCheck } from "./success-check";

export default function Example() {
  const [vez, setVez] = useState(0);

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center">
      <SuccessCheck key={vez} label="Pagamento confirmado" />
      <p className="text-sm font-medium">Pagamento confirmado</p>
      <Button variant="ghost" size="sm" onClick={() => setVez(vez + 1)}>
        Ver de novo
      </Button>
    </div>
  );
}
