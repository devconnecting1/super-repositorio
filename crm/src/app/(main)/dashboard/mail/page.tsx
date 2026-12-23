import Link from "next/link";

import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
};

export default function Page() {
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-sm leading-none font-medium">Prévia do e-mail</h1>
          <p className="text-muted-foreground text-sm">
            Este quadro mostra a tela de e-mail. Abra em tela cheia para ver melhor.
          </p>
        </div>
        <Button asChild variant="ghost" size="icon-sm">
          <Link href="/mail" prefetch={false} target="_blank" rel="noreferrer" aria-label="Abrir o e-mail em outra aba">
            <ExternalLink />
          </Link>
        </Button>
      </div>

      <iframe src="/mail" title="Prévia do e-mail" className="bg-background min-h-0 flex-1 rounded-lg border" />
    </div>
  );
}
