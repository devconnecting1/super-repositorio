import Link from "next/link";

import { siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SupportCard() {
  return (
    <Card size="sm" className="overflow-hidden shadow-none group-data-[collapsible=icon]:hidden">
      <CardHeader className="min-w-0 px-4">
        <CardTitle className="truncate text-sm">Tem uma ideia?</CardTitle>
        <CardDescription className="line-clamp-3">
          Sugira um recurso ou converse sobre um projeto sob medida pelo&nbsp;
          <Link
            href="https://wa.me/5521974699723"
            target="_blank"
            rel="noreferrer"
            aria-label="Falar pelo WhatsApp"
            className="text-foreground inline-flex items-center"
          >
            <SimpleIcon icon={siWhatsapp} aria-hidden className="fill-foreground size-3" />
          </Link>
          &nbsp;ou pelo{" "}
          <Link
            href="https://matheus-moraes-chi.vercel.app"
            target="_blank"
            rel="noreferrer"
            className="text-foreground hover:underline"
          >
            portfólio
          </Link>
          .
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
