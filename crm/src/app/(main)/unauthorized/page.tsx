import Link from "next/link";

import { Lock } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function page() {
  return (
    <div className="bg-background flex min-h-dvh flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md text-center">
        <Lock className="text-primary mx-auto size-12" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Essa tela não está disponível</h1>
        <p className="text-muted-foreground mt-4">
          O painel mostra o que já funciona para o ramo da empresa. O ramo é trocado em Configurações, na parte Empresa.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Link href="/dashboard/empresa" className="text-sm font-medium underline underline-offset-4" prefetch={false}>
            Abrir Empresa
          </Link>
          <Link
            href="/dashboard/default"
            className="bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary inline-flex items-center rounded-md px-4 py-2 text-sm font-medium shadow-xs transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
            prefetch={false}
          >
            Ir para o início
          </Link>
        </div>
      </div>
    </div>
  );
}
