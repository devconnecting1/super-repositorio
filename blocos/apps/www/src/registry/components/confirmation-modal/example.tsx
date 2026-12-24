"use client";

import { Button } from "@blocos/blocks-ui/components/button";

import { ConfirmationModal } from "./confirmation-modal";

export default function Example() {
  return (
    <div className="flex justify-center">
      <ConfirmationModal
        trigger={<Button variant="outline">Encerrar contrato</Button>}
        title="Encerrar o contrato?"
        description="O imóvel volta para a lista de disponíveis."
        variant="warning"
        confirmLabel="Encerrar contrato"
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 800))}
      >
        <ul className="list-disc pl-5 text-sm text-muted-foreground">
          <li>As cobranças futuras são canceladas.</li>
          <li>O histórico continua guardado.</li>
        </ul>
      </ConfirmationModal>
    </div>
  );
}
