import type { Metadata } from "next";

import { DocsPage } from "@/features/docs/docs-page";
import { guides } from "@/features/docs/guides";

const title = "Primeiros passos";
const description = "Instalação, cores, tema, tipografia, ícones, textos e acessibilidade.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/primeiros-passos" } };

export default function Page() {
  return (
    <DocsPage
      section="primeiros-passos"
      base="/primeiros-passos"
      title={title}
      description={description}
      pages={guides.map(({ component, ...guide }) => {
        void component;
        return guide;
      })}
    />
  );
}
