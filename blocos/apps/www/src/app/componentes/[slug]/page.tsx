import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteSidebar } from "@/components/site-sidebar";
import { components } from "@/features/components/catalog";
import { componentGroups } from "@/features/components/groups";
import { ExampleSection } from "@/features/docs/example-section";
import { PreviewFrame } from "@/features/gallery/preview-frame";
import { BlockInstallation } from "@/features/installation/block-installation";
import { CommandCard } from "@/features/installation/command-card";
import {
  getExampleExtras,
  getExampleSource,
  getInstallation,
  getOfficialInstallation,
} from "@/features/installation/get-installation";
import { site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return components.map((component) => ({ slug: component.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = components.find((component) => component.id === slug);

  if (!item) notFound();

  return {
    title: item.title,
    description: item.description,
    alternates: { canonical: `/componentes/${item.id}` },
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${item.title} - ${site.name}`,
      description: item.description,
      url: `/componentes/${item.id}`,
    },
  };
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = components.find((component) => component.id === slug);

  if (!item) notFound();

  const Component = item.component;
  const official = item.origin === "shadcn";
  const installation = official ? await getOfficialInstallation(item.id) : await getInstallation(item.id);
  const extras = official ? [] : await getExampleExtras(item.id);
  const group = componentGroups.find((option) => option.value === item.group);
  const examples = await Promise.all(
    item.examples.map(async (example) => {
      const [code, needs] = await Promise.all([
        getExampleSource(item.id, example.id),
        getExampleExtras(item.id, `example-${example.id}`),
      ]);
      // Num componente oficial, o próprio comando de instalação já traz o nome dele.
      const extras = needs.filter((name) => !official || name !== item.id);
      return { ...example, code, extras };
    }),
  );

  return (
    <main className="mx-auto grid min-h-dvh max-w-480 gap-12 px-6 py-8 sm:px-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16 lg:p-8 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-20">
      <SiteSidebar title={item.title} description={item.description} section="componentes" />
      <article className="flex min-w-0 flex-col gap-6">
        <div className="flex min-h-8 items-center justify-between gap-4">
          <nav aria-label="Você está em" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <li className="whitespace-nowrap">{group?.label}</li>
              <li aria-hidden="true" className="text-foreground/25">
                /
              </li>
              <li aria-current="page" className="truncate">
                {item.english}
              </li>
            </ol>
          </nav>
          <Link
            href="/componentes"
            aria-label="Voltar aos componentes"
            className="ml-auto flex h-8 shrink-0 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar<span className="hidden sm:inline"> aos componentes</span>
          </Link>
        </div>
        <p className="text-sm">
          <span className="font-medium">Quando usar:</span> {item.when}
        </p>
        <BlockInstallation
          key={item.id}
          {...installation}
          installationNote={
            <p className="text-sm text-muted-foreground">
              {official
                ? "Componente oficial do shadcn/ui: entra no seu projeto com o estilo da sua configuração."
                : "Componente do Blocos: o código é copiado para o seu projeto e você pode mudar o que quiser."}
            </p>
          }
          usageNote={
            extras.length > 0 ? (
              <>
                <p className="text-sm text-muted-foreground">Este exemplo também usa:</p>
                <CommandCard commands={[{ shadcn: `add ${extras.join(" ")}` }]} />
              </>
            ) : undefined
          }
          preview={
            <section aria-label={`Prévia de ${item.title}`} className="flex min-w-0 flex-1 flex-col">
              <PreviewFrame colSpan={item.width} interactive className="component-preview min-h-96 flex-1 sm:min-h-128">
                <Component />
              </PreviewFrame>
            </section>
          }
        />
        {examples.length > 0 && (
          <div className="mt-4 flex min-w-0 flex-col gap-8">
            <h2 className="text-lg font-light tracking-tight">Mais exemplos</h2>
            {examples.map((example) => (
              <ExampleSection
                key={example.id}
                id={example.id}
                title={example.title}
                component={example.component}
                code={example.code}
                note="Este exemplo também usa:"
                add={example.extras}
                wide={item.width === 2}
              />
            ))}
          </div>
        )}
      </article>
      <SiteFooter className="lg:hidden" />
    </main>
  );
}
