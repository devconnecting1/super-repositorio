import Link from "next/link";

import { QrCode } from "lucide-react";

import { Button } from "@/components/ui/button";
import { pixKeyName } from "@/lib/pix";
import { RECEIVING_PATH } from "@/lib/settings";
import type { Receiving } from "@/server/cobranca/page-data";

/** Situação do PIX nas cobranças, com a chave da própria empresa. */
export function PixPanel({ receiving }: { receiving: Receiving }) {
  if (receiving.state !== "ready") {
    return (
      <p className="text-muted-foreground rounded-lg border p-3 text-sm">
        {receiving.state === "demo"
          ? "Com conta, o SIGRA monta o QR e o PIX copia e cola de cada cobrança, com a chave da sua empresa."
          : "O PIX nas cobranças ainda não está liberado."}
      </p>
    );
  }

  const { account, locked, isOwner } = receiving;
  return (
    <section aria-label="PIX" className="bg-card flex flex-wrap items-center gap-3 rounded-lg border p-3">
      <QrCode aria-hidden className="text-muted-foreground size-4 shrink-0" />
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-medium">{account ? "PIX nas cobranças" : "Receba por PIX"}</p>
        <p className="text-muted-foreground text-xs">
          {locked ??
            (account
              ? `Chave: ${pixKeyName(account.kind).toLowerCase()}, em nome de ${account.holder}.`
              : "O dinheiro cai direto na conta da sua empresa. Cadastre a chave para o SIGRA montar o QR.")}
        </p>
      </div>
      {isOwner && (account !== null || !locked) && (
        <Button asChild variant={account ? "ghost" : "default"} size={account ? "sm" : "default"}>
          <Link href={RECEIVING_PATH} prefetch={false} scroll={false}>
            {account ? "Trocar chave" : "Cadastrar chave PIX"}
          </Link>
        </Button>
      )}
      {!isOwner && !account && !locked && (
        <p className="text-muted-foreground text-xs">Quem cadastra é o dono da conta.</p>
      )}
    </section>
  );
}
