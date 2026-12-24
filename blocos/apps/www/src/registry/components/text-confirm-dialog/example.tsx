"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { useState } from "react";

import { TextConfirmDialog } from "./text-confirm-dialog";

export default function Example() {
  const [excluida, setExcluida] = useState(false);

  return (
    <div className="flex flex-col items-center gap-2">
      <TextConfirmDialog
        trigger={<Button variant="destructive">Excluir empresa</Button>}
        title="Excluir a empresa?"
        description="Clientes, cobranças e arquivos serão apagados para sempre."
        confirmText="Estúdio Ipê"
        confirmLabel="Excluir empresa"
        onConfirm={() => setExcluida(true)}
      />
      <p role="status" className="text-sm text-muted-foreground">
        {excluida ? "Exemplo: a empresa seria excluída agora." : ""}
      </p>
    </div>
  );
}
