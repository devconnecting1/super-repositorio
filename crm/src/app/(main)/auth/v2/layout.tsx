import type { ReactNode } from "react";

import { AppLogo } from "@/components/app-logo";
import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/config/app-config";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main>
      <div className="mx-auto grid min-h-dvh max-w-[120rem] grid-cols-1 p-2 lg:grid-cols-2">
        {/* O painel tem sempre a altura da tela e acompanha a rolagem, em vez de esticar com o formulário. */}
        <div className="bg-primary order-2 hidden rounded-3xl lg:sticky lg:top-2 lg:flex lg:h-[calc(100dvh-1rem)] lg:self-start">
          <div className="text-primary-foreground absolute top-10 space-y-1 px-10">
            <AppLogo className="size-10" />
            <h1 className="text-2xl font-medium">{APP_CONFIG.name}</h1>
            <p className="text-sm">Criar. Construir. Lançar. Repetir.</p>
          </div>

          <div className="absolute bottom-10 flex w-full justify-between px-10">
            <div className="text-primary-foreground flex-1 space-y-1">
              <h2 className="font-medium">Pronto para começar?</h2>
              <p className="text-sm">Organize clientes, vendas e atendimento num só lugar.</p>
            </div>
            <Separator orientation="vertical" className="mx-3 h-auto!" />
            <div className="text-primary-foreground flex-1 space-y-1">
              <h2 className="font-medium">Precisa de ajuda?</h2>
              <p className="text-sm">
                <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  Fale com a gente pelo WhatsApp
                </a>
                .
              </p>
            </div>
          </div>
        </div>
        <div className="short:py-12 relative order-1 flex h-full px-4 py-16">{children}</div>
      </div>
    </main>
  );
}
