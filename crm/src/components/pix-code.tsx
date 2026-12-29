"use client";

import { Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** O QR e o PIX copia e cola. O fundo do QR é sempre branco: a câmera do banco lê melhor, também no tema escuro. */
export function PixCode({ code, label }: { code: string; label: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Código PIX copiado.");
    } catch {
      toast.error("Não consegui copiar. Toque no código para selecionar.");
    }
  }

  return (
    <div className="flex max-w-xs flex-col items-center gap-3">
      <div className="rounded-lg border bg-white p-2">
        <QRCodeSVG value={code} size={192} level="M" marginSize={4} title={label} />
      </div>
      <p className="text-muted-foreground w-full rounded-lg border p-2 font-mono text-xs break-all select-all">
        {code}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={copy}>
        <Copy aria-hidden data-icon="inline-start" />
        Copiar código
      </Button>
    </div>
  );
}
