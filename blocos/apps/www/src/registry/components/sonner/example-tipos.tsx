"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Toaster } from "@blocos/blocks-ui/components/sonner";
import { toast } from "sonner";

export default function Example() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button variant="outline" onClick={() => toast.error("Não foi possível salvar. Confira a internet.")}>
        Erro
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
            loading: "Enviando cobrança",
            success: "Cobrança enviada",
            error: "A cobrança não saiu",
          })
        }
      >
        Carregando
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast("Cliente arquivado", { action: { label: "Desfazer", onClick: () => toast("Cliente de volta") } })
        }
      >
        Desfazer
      </Button>
      <Toaster containerAriaLabel="Avisos" />
    </div>
  );
}
