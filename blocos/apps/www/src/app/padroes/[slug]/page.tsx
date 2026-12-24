import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocsPage } from "@/features/docs/docs-page";
import { ExampleSection } from "@/features/docs/example-section";
import { getPatternSource } from "@/features/docs/pattern-source";
import { patterns } from "@/features/docs/patterns";
import { Lista, Texto, Titulo } from "@/features/docs/prose";

export const dynamicParams = false;

export function generateStaticParams() {
  return patterns.map((pattern) => ({ slug: pattern.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pattern = patterns.find((item) => item.slug === slug);

  if (!pattern) notFound();

  return {
    title: pattern.title,
    description: pattern.description,
    alternates: { canonical: `/padroes/${pattern.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pattern = patterns.find((item) => item.slug === slug);

  if (!pattern) notFound();

  const examples = await Promise.all(
    pattern.examples.map(async (example) => ({ ...example, ...(await getPatternSource(example.file)) })),
  );

  return (
    <DocsPage
      section="padroes"
      base="/padroes"
      title={pattern.title}
      description={pattern.description}
      current={pattern.slug}
      pages={patterns.map(({ slug, title, description }) => ({ slug, title, description }))}
    >
      <article className="flex min-w-0 flex-col gap-4">
        <Texto>
          <span className="font-medium">Quando usar:</span> {pattern.when}
        </Texto>
        <Titulo>Recomendações</Titulo>
        <Lista itens={pattern.tips} />
        <div className="mt-4 flex min-w-0 flex-col gap-8">
          {examples.map((example) => (
            <ExampleSection
              key={example.file}
              id={example.file}
              title={example.title}
              component={example.component}
              code={example.code}
              note="Instale o que ele usa:"
              add={example.add}
              wide
            />
          ))}
        </div>
      </article>
    </DocsPage>
  );
}
