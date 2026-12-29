import Link from "next/link";

import { cn } from "cn";
import { UserPlus } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

/** Os dois caminhos de quem chega: criar a conta ou conversar. Quem já tem conta entra pelo topo. */
export function CallToAction({ className }: { readonly className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-2 sm:gap-3", className)}>
      <Button asChild>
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
  );
}
