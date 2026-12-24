import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocsPage } from "@/features/docs/docs-page";
import { guides } from "@/features/docs/guides";

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);

  if (!guide) notFound();

  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/primeiros-passos/${guide.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);

  if (!guide) notFound();

  const Content = guide.component;

  return (
    <DocsPage
      section="primeiros-passos"
      base="/primeiros-passos"
      title={guide.title}
      description={guide.description}
      current={guide.slug}
      pages={guides.map(({ component, ...item }) => {
        void component;
        return item;
      })}
    >
      <article className="flex min-w-0 flex-col gap-4">
        <Content />
      </article>
    </DocsPage>
  );
}
