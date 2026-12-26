"use client";

import Link from "next/link";

import { Landmark, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RECEIVING_PATH } from "@/lib/settings";
import { useSave } from "@/lib/use-save.client";
import type { Gateway } from "@/server/cobranca/page-data";
import { refreshCharges } from "@/server/cobranca-actions";

/** Situação do recebimento por boleto e cartão, na conta Stripe da própria empresa. */
export function GatewayPanel({ gateway }: { gateway: Gateway }) {
  if (gateway.state === "demo" || gateway.state === "closed") {
    return (
      <p className="text-muted-foreground rounded-lg border p-3 text-sm">
        {gateway.state === "demo"
          ? "Com conta, a sua empresa liga a Stripe dela e o SIGRA gera o link de pagamento de cada cobrança."
          : "O recebimento por boleto e cartão ainda não está liberado."}
      </p>
    );
  }

  return (
    <section aria-label="Boleto e cartão" className="bg-card flex flex-wrap items-center gap-3 rounded-lg border p-3">
      <Landmark aria-hidden className="text-muted-foreground size-4 shrink-0" />
      <div className="min-w-0 flex-1 basis-56">
        {gateway.state === "off" ? (
          <>
            <p className="text-sm font-medium">Receba por boleto e cartão</p>
            <p className="text-muted-foreground text-xs">
              {gateway.locked ?? "O dinheiro cai na conta Stripe da sua empresa e a baixa é automática."}
            </p>
          </>
        ) : (
          <>
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
              Boleto e cartão ligados
              {gateway.test && <Badge variant="outline">Modo de teste</Badge>}
            </p>
            <p className="text-muted-foreground truncate text-xs">Conta Stripe: {gateway.accountName}</p>
            {gateway.locked && <p className="text-muted-foreground text-xs">{gateway.locked}</p>}
          </>
        )}
      </div>
      {gateway.state === "on" && <Manage isOwner={gateway.isOwner} />}
      {gateway.state === "off" &&
        !gateway.locked &&
        (gateway.isOwner ? (
          <Button asChild>
            <Link href={RECEIVING_PATH} prefetch={false} scroll={false}>
              Ligar conta da Stripe
            </Link>
          </Button>
        ) : (
          <p className="text-muted-foreground text-xs">Quem liga é o dono da conta.</p>
        ))}
    </section>
  );
}

function Manage({ isOwner }: { isOwner: boolean }) {
  const { saving, run } = useSave();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={saving}
        onClick={() => run(refreshCharges, () => toast.success("Pagamentos conferidos."))}
      >
        <RefreshCw aria-hidden data-icon="inline-start" />
        Conferir pagamentos
      </Button>
      {isOwner && (
        <Button asChild variant="ghost" size="sm">
          <Link href={RECEIVING_PATH} prefetch={false} scroll={false}>
            Configurar
          </Link>
        </Button>
      )}
    </div>
  );
}
