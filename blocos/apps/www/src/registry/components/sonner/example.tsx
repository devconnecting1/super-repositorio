"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Toaster } from "@blocos/blocks-ui/components/sonner";
import { toast } from "sonner";

export default function Example() {
  return (
    <div className="flex justify-center">
      <Button variant="outline" onClick={() => toast.success("Cobrança enviada para Marina Duarte")}>
        Enviar cobrança
      </Button>
      <Toaster containerAriaLabel="Avisos" />
    </div>
  );
}
