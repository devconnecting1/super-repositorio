import Link from "next/link";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteSidebar } from "@/components/site-sidebar";

type DocsLink = { slug: string; title: string; description: string };

/** Página de texto: título na lateral, o conteúdo e os links das outras páginas da seção. */
export function DocsPage({
  section,
  base,
  title,
  description,
  pages,
  current,
  children,
}: {
  section: "padroes" | "primeiros-passos";
  base: string;
  title: string;
  description: string;
  pages: DocsLink[];
  current?: string;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-480 grid-rows-[auto_1fr_auto] gap-12 px-6 py-8 sm:px-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-none lg:gap-16 lg:p-8 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-20">
      <SiteSidebar title={title} description={description} section={section} />
      <div className="flex w-full max-w-4xl min-w-0 flex-col gap-8">
        {current && (
          <nav aria-label="Páginas desta seção">
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {pages.map((page) => (
                <li key={page.slug}>
                  <Link
                    href={`${base}/${page.slug}`}
                    prefetch={false}
                    aria-current={page.slug === current ? "page" : undefined}
                    className="text-muted-foreground underline-offset-8 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring aria-[current=page]:text-foreground aria-[current=page]:underline"
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {children ?? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {pages.map((page) => (
              <li key={page.slug}>
                <Link
                  href={`${base}/${page.slug}`}
                  prefetch={false}
                  className="flex h-full flex-col gap-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <h2 className="text-base font-medium">{page.title}</h2>
                  <p className="text-sm text-muted-foreground">{page.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SiteFooter className="lg:hidden" />
    </main>
  );
}
