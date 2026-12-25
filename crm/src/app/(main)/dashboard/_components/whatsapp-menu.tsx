"use client";

import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SegmentId } from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { messageText, readyMessages } from "@/lib/messages";
import { useWhatsAppGuard } from "@/lib/use-presentation.client";
import { brazilWhatsApp, whatsappLink } from "@/lib/whatsapp";

/**
 * O botão do WhatsApp de uma pessoa, com as mensagens prontas do segmento. Só aparece com um número brasileiro
 * de verdade; na apresentação aparece para mostrar como é, mas não abre nada.
 */
export function WhatsAppMenu({
  name,
  phone,
  segmentId,
  size = "sm",
  iconOnly = false,
}: {
  name: string;
  phone: string | undefined;
  segmentId: SegmentId;
  size?: "sm" | "default";
  iconOnly?: boolean;
}) {
  const account = useAccount();
  const guard = useWhatsAppGuard();
  if (!phone || !(account?.presentation || brazilWhatsApp(phone))) return null;

  const company = account?.company ?? null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={iconOnly ? "icon-sm" : size} aria-label={`WhatsApp de ${name}`}>
          <MessageCircle aria-hidden data-icon={iconOnly ? undefined : "inline-start"} />
          {!iconOnly && "WhatsApp"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-1.5rem)]">
        <DropdownMenuLabel>Mensagens prontas</DropdownMenuLabel>
        {readyMessages(segmentId, account?.readyMessages).map((message) => {
          const text = messageText(message, name, company);
          return (
            <DropdownMenuItem key={message.id} asChild className="flex-col items-start gap-0.5">
              <a href={whatsappLink(text, phone)} target="_blank" rel="noreferrer" onClick={guard}>
                <span>{message.title}</span>
                <span className="text-muted-foreground line-clamp-2 text-xs">{text}</span>
              </a>
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={whatsappLink("", phone)} target="_blank" rel="noreferrer" onClick={guard}>
            Abrir a conversa sem texto
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
