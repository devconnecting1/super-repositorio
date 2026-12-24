"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { useState } from "react";

import { Banner } from "./banner";

export default function Example() {
  const [aberto, setAberto] = useState(true);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border">
        {aberto ? (
          <Banner
            title="Manutenção no domingo."
            description="O sistema fica fora das 2h às 3h."
            onDismiss={() => setAberto(false)}
          />
        ) : (
          <Button variant="ghost" size="sm" className="w-full" onClick={() => setAberto(true)}>
            Mostrar o aviso de novo
          </Button>
        )}
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Banner
          variant="warning"
          title="Pagamento pendente."
          action={
            <Button size="sm" variant="outline">
              Pagar
            </Button>
          }
        />
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Banner variant="danger" title="Sem conexão." description="Nada está sendo salvo." />
      </div>
    </div>
  );
}
