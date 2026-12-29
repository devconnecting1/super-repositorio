"use client";

import { MessageCircle } from "lucide-react";

import { PixCode } from "@/components/pix-code";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAccount } from "@/lib/account-context.client";
import { type PixAccount, pixCode, pixTxid } from "@/lib/pix";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { formatCurrency } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

import { type Charge, reminderText } from "./data";

/** O PIX de uma cobrança: o QR para mostrar na hora e o código para mandar pelo WhatsApp. */
export function PixDialog({
  charge,
  account,
  example,
  onClose,
}: {
  charge: Charge | null;
  account: PixAccount;
  /** Dados de demonstração: a chave não existe. */
  example: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={charge !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {charge && <PixBody charge={charge} account={account} example={example} />}
      </DialogContent>
    </Dialog>
  );
}

function PixBody({ charge, account, example }: { charge: Charge; account: PixAccount; example: boolean }) {
  const company = useAccount()?.company ?? null;
  const guard = useWhatsAppGuard();
  const code = pixCode(account, charge.value, pixTxid("C", charge.id));
  const reminder = `${reminderText(charge, company, new Date())} O PIX copia e cola vai na próxima mensagem.`;
  const messages = [
    { label: "Mandar lembrete", text: reminder },
    { label: "Mandar código", text: code },
  ];

  return (
    <>
      <DialogHeader>
        <DialogTitle>Cobrar por PIX</DialogTitle>
        <DialogDescription>
          {charge.person}, {formatCurrency(charge.value)}. O dinheiro vai para {account.holder}.
          {example && " Exemplo: esta chave não existe."}
        </DialogDescription>
      </DialogHeader>
      <div className="flex justify-center">
        <PixCode code={code} label={`QR do PIX de ${charge.person}`} />
      </div>
      <DialogFooter>
        {messages.map((message) => (
          <Button key={message.label} asChild variant="outline">
            {/* O número só entra quando vem do cadastro da empresa; exemplo abre sem contato. */}
            <a href={whatsappLink(message.text, charge.phone)} target="_blank" rel="noreferrer" onClick={guard}>
              <MessageCircle aria-hidden data-icon="inline-start" />
              {message.label}
            </a>
          </Button>
        ))}
      </DialogFooter>
    </>
  );
}
