import Link from "next/link";

import { Inbox, MessageCircle } from "lucide-react";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { APP_CONFIG } from "@/config/app-config";
import { INBOX } from "@/data/products";

export const metadata: Metadata = {
  title: INBOX.name,
  description: "A caixa de entrada do SIGRA para as conversas da empresa. Em construção.",
  alternates: {
    canonical: INBOX.path,
  },
};

const CHANNELS = [
  "WhatsApp",
  "Instagram",
  "Messenger",
  "E-mail",
  "Chat no site",
  "Telegram",
  "Mercado Livre",
  "TikTok",
];

const NOTIFY_LINK = `${APP_CONFIG.whatsapp}?text=${encodeURIComponent("Olá! Quero saber quando a Caixa de Entrada do SIGRA funcionar.")}`;

export default function Page() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Inbox aria-hidden />
        </EmptyMedia>
        <EmptyTitle>A conexão dos canais ainda não funciona</EmptyTitle>
        <EmptyDescription>
          A Caixa de Entrada está em construção. Ela vai juntar as mensagens destes canais num lugar só, ligadas aos
          seus clientes.
        </EmptyDescription>
      </EmptyHeader>
      <ul className="flex max-w-md flex-wrap justify-center gap-1.5">
        {CHANNELS.map((channel) => (
          <li key={channel}>
            <Badge variant="outline">{channel}</Badge>
          </li>
        ))}
      </ul>
      <EmptyContent className="flex-row flex-wrap justify-center">
        <Button asChild>
          <a href={NOTIFY_LINK} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden data-icon="inline-start" />
            Quero ser avisado
          </a>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard/clientes" prefetch={false}>
            Ver meus clientes
          </Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
