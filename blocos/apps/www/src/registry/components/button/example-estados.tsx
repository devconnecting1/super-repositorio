"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { useState } from "react";

export default function Example() {
  const [salvando, setSalvando] = useState(false);

  function salvar() {
    setSalvando(true);
    setTimeout(() => setSalvando(false), 1500);
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button onClick={salvar} disabled={salvando}>
        {salvando && <Spinner aria-label="Salvando" />}
        {salvando ? "Salvando" : "Salvar proposta"}
      </Button>
      <Button variant="outline" disabled>
        Sem permissão
      </Button>
    </div>
  );
}
