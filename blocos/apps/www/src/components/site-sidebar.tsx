import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const sections = [
  { id: "blocos", href: "/", label: "Blocos" },
  { id: "componentes", href: "/componentes", label: "Componentes" },
  { id: "padroes", href: "/padroes", label: "Padrões de tela" },
  { id: "primeiros-passos", href: "/primeiros-passos", label: "Primeiros passos" },
] as const;

export function SiteSidebar({
  title = "Uma coleção de blocos de interface enxutos e reutilizáveis",
  description = "Feitos com React, Tailwind CSS e shadcn/ui.",
  section = "blocos",
}: {
  title?: string;
  description?: string;
  /** `null` quando a página não é de nenhuma seção. */
  section?: (typeof sections)[number]["id"] | null;
}) {
  return (
    <aside className="flex flex-col gap-12 lg:sticky lg:top-8 lg:h-[calc(100dvh-4rem)] lg:self-start">
      <SiteHeader />
      <div className="flex max-w-sm flex-col gap-4">
        <h1 className="text-4xl font-light tracking-tight text-balance lg:text-3xl">{title}</h1>
        <p className="max-w-64 text-sm leading-relaxed text-muted-foreground">{description}</p>
        <nav aria-label="Seções do site" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {sections.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              prefetch={false}
              aria-current={item.id === section ? "page" : undefined}
              className="text-muted-foreground underline-offset-8 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring aria-[current=page]:text-foreground aria-[current=page]:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <SiteFooter className="hidden lg:block" />
    </aside>
  );
}
