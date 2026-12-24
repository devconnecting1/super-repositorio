import type { Metadata } from "next";

import { SiteFooter } from "@/components/site-footer";
import { SiteSidebar } from "@/components/site-sidebar";
import { components } from "@/features/components/catalog";
import { ComponentsGallery } from "@/features/components/components-gallery";
import { site } from "@/lib/site";

const title = "Componentes de interface";
const description =
  "Botões, campos, dados, conversa, avisos, janelas e navegação, com prévia, exemplos e quando usar cada um.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/componentes" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${title} - ${site.name}`,
    description,
    url: "/componentes",
  },
};

export default function ComponentsPage() {
  // A prévia fica de fora: funções não passam do servidor para o navegador.
  const items = components.map((entry) => {
    const { component, examples, ...item } = entry;
    void component;
    return { ...item, examples: examples.length };
  });

  return (
    <main className="mx-auto grid min-h-dvh max-w-480 grid-rows-[auto_1fr_auto] gap-12 px-6 py-8 sm:px-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-none lg:gap-16 lg:p-8 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-20">
      <SiteSidebar title={title} description={description} section="componentes" />
      <ComponentsGallery items={items} />
      <SiteFooter className="lg:hidden" />
    </main>
  );
}
