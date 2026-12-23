import Link from "next/link";

import { ArrowUpRight } from "lucide-react";
import { siGithub } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

export function Intro() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl" id="hero-title">
          Um CRM bem acabado, em português e pronto para adaptar ao seu negócio.
        </h1>
        <p className="text-muted-foreground text-sm leading-6 sm:text-base">
          Telas de vendas, finanças, operações e atendimento, todas com o mesmo cuidado visual.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 sm:gap-3">
        <Button asChild>
          <Link href="/dashboard/crm" prefetch={false}>
            Ver demonstração
            <ArrowUpRight aria-hidden="true" data-icon="inline-end" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <a href={APP_CONFIG.repository} target="_blank" rel="noreferrer">
            <SimpleIcon icon={siGithub} aria-hidden className="size-4 fill-current" />
            Ver código
          </a>
        </Button>
      </div>
    </div>
  );
}
