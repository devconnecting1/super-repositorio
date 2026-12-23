import Link from "next/link";

import { ArrowUpRight, UserPlus } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

export function Intro() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl" id="hero-title">
          SIGRA: um CRM em português, pronto para adaptar ao seu negócio.
        </h1>
        <p className="text-muted-foreground text-sm leading-6 sm:text-base">
          Sistema Integrado de Gestão de Relacionamento e Atendimento, com telas de vendas, finanças e operações.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 sm:gap-3">
        <Button asChild>
          <Link href="/dashboard/crm" prefetch={false}>
            Ver demonstração
            <ArrowUpRight aria-hidden="true" data-icon="inline-end" />
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/auth/v2/register" prefetch={false}>
            <UserPlus aria-hidden="true" data-icon="inline-start" />
            Criar conta
          </Link>
        </Button>
        <Button asChild variant="outline">
          <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer">
            <SimpleIcon icon={siWhatsapp} aria-hidden className="size-4 fill-current" />
            Falar pelo WhatsApp
          </a>
        </Button>
      </div>
    </div>
  );
}
