import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteSidebar } from "@/components/site-sidebar";

export const metadata: Metadata = { title: "Página não encontrada" };

const destinos = [
  { href: "/", titulo: "Blocos", texto: "Partes prontas de uma tela." },
  { href: "/componentes", titulo: "Componentes", texto: "As peças, com prévia e exemplos." },
  { href: "/padroes", titulo: "Padrões de tela", texto: "Como montar telas inteiras." },
  { href: "/primeiros-passos", titulo: "Primeiros passos", texto: "Instalação, cores, tema e textos." },
];

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-480 grid-rows-[auto_1fr_auto] gap-12 px-6 py-8 sm:px-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-none lg:gap-16 lg:p-8 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-20">
      <SiteSidebar
        title="Página não encontrada"
        description="O endereço pode ter um erro de digitação, ou a página mudou de lugar."
        section={null}
      />
      <ul className="grid w-full max-w-4xl content-start gap-3 sm:grid-cols-2">
        {destinos.map((destino) => (
          <li key={destino.href}>
            <Link
              href={destino.href}
              prefetch={false}
              className="flex h-full flex-col gap-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <h2 className="text-base font-medium">{destino.titulo}</h2>
              <p className="text-sm text-muted-foreground">{destino.texto}</p>
            </Link>
          </li>
        ))}
      </ul>
      <SiteFooter className="lg:hidden" />
    </main>
  );
}
