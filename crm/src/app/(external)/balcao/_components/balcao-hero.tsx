import Link from "next/link";

import { MessageCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { NOTIFY_LINK } from "../contact";
import { InboxPreview } from "./inbox-preview";

export function BalcaoHero() {
  return (
    <section aria-labelledby="balcao-titulo" className="grid items-center gap-8 lg:grid-cols-[2fr_3fr] lg:gap-10">
      <div className="flex flex-col items-start gap-5">
        <Badge variant="outline">Em breve</Badge>
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl leading-tight font-medium tracking-tight text-balance sm:text-4xl" id="balcao-titulo">
            Todas as conversas da empresa num balcão só.
          </h1>
          <p className="text-muted-foreground text-sm leading-6 sm:text-base sm:leading-7">
            WhatsApp, Instagram, Messenger, e-mail e outros canais numa caixa de entrada para a equipe inteira, ligada
            aos clientes do SIGRA. Estamos construindo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Button asChild>
            <a href={NOTIFY_LINK} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden data-icon="inline-start" />
              Quero ser avisado
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link href="/" prefetch={false}>
              Conhecer o SIGRA
            </Link>
          </Button>
        </div>
      </div>
      <InboxPreview />
    </section>
  );
}
