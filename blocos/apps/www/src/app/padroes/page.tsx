import type { Metadata } from "next";

import { DocsPage } from "@/features/docs/docs-page";
import { patterns } from "@/features/docs/patterns";

const title = "Padrões de tela";
const description = "Como montar formulários, tabelas, telas vazias, painéis, agenda e atendimento com as peças.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/padroes" } };

export default function Page() {
  return (
    <DocsPage
      section="padroes"
      base="/padroes"
      title={title}
      description={description}
      pages={patterns.map(({ slug, title, description }) => ({ slug, title, description }))}
    />
  );
}
