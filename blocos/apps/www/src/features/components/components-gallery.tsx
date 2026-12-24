"use client";

import { Skeleton } from "@blocos/blocks-ui/components/skeleton";
import { Input } from "@blocos/blocks-ui/components/input";
import { cn } from "cn";
import Link from "next/link";
import { useDeferredValue, useState, Suspense } from "react";
import { useInView } from "react-intersection-observer";

import { componentGroups, type ComponentGroup } from "@/features/components/groups";
import { componentPreviews } from "@/features/components/lazy-component-previews";
import type { CatalogComponent } from "@/features/components/types";
import { PreviewErrorBoundary } from "@/features/gallery/preview-error-boundary";

type Item = Omit<CatalogComponent, "component" | "examples"> & { examples: number };

const levels = [
  { value: "all", label: "Básicos e compostos" },
  { value: "basico", label: "Básicos" },
  { value: "composto", label: "Compostos" },
] as const;

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const filterClass =
  "py-1 text-[15px] font-[450] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring aria-pressed:text-foreground";

export function ComponentsGallery({ items }: { items: Item[] }) {
  const [group, setGroup] = useState<ComponentGroup | "all">("all");
  const [level, setLevel] = useState<(typeof levels)[number]["value"]>("all");
  const [search, setSearch] = useState("");
  const query = normalize(useDeferredValue(search).trim());
  const visible = items.filter(
    (item) =>
      (group === "all" || item.group === group) &&
      (level === "all" || item.level === level) &&
      (!query || normalize(`${item.title} ${item.english} ${item.description}`).includes(query)),
  );
  const count = `${visible.length} ${visible.length === 1 ? "componente" : "componentes"}`;

  return (
    <section aria-label="Componentes" className="@container/components flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Input
          type="search"
          aria-label="Buscar componente"
          placeholder="Buscar em português ou inglês"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-10 bg-card"
        />
        <div role="group" aria-label="Tamanho da peça" className="flex flex-wrap gap-x-4 gap-y-1">
          {levels.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={level === option.value}
              onClick={() => setLevel(option.value)}
              className={filterClass}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label="Grupos de componentes" className="flex flex-wrap gap-x-4 gap-y-1">
            {[{ value: "all" as const, label: "Todos" }, ...componentGroups].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={group === option.value}
                onClick={() => setGroup(option.value)}
                className={filterClass}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p
            role="status"
            className="ml-auto text-[15px] font-[450] whitespace-nowrap text-muted-foreground tabular-nums"
          >
            {count}
          </p>
        </div>
      </div>
      {visible.length === 0 && <p className="py-16 text-center text-muted-foreground">Nenhum componente encontrado.</p>}
      {componentGroups.map((section) => {
        const list = visible.filter((item) => item.group === section.value);
        if (list.length === 0) return null;
        return (
          <div key={section.value} className="flex flex-col gap-3">
            <h2 className="text-lg font-light tracking-tight">{section.label}</h2>
            <ul className="grid grid-flow-row-dense grid-cols-1 gap-3 @min-[38rem]/components:grid-cols-2 @min-[58rem]/components:grid-cols-3">
              {list.map((item) => (
                <li key={item.id} className={cn("min-w-0", item.width === 2 && "@min-[38rem]/components:col-span-2")}>
                  <ComponentCard item={item} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

function ComponentCard({ item }: { item: Item }) {
  const { ref, inView } = useInView({ rootMargin: "400px 0px", triggerOnce: true, fallbackInView: true });
  const Preview = componentPreviews[item.id];
  const placeholder = (
    <Skeleton aria-hidden="true" className="h-full min-h-64 rounded-none bg-preview motion-reduce:animate-none" />
  );

  return (
    <div ref={ref} className="relative flex h-full flex-col bg-preview">
      <div className="relative min-h-64 flex-1">
        {inView ? (
          <PreviewErrorBoundary id={item.id} title={item.title}>
            <Suspense fallback={placeholder}>
              <div
                inert
                className="component-preview grid h-full min-h-64 grid-cols-[minmax(0,1fr)] place-content-center justify-items-center overflow-hidden p-5"
              >
                <div className={cn("w-full min-w-0", item.width === 2 ? "max-w-2xl" : "max-w-xs")}>
                  <Preview />
                </div>
              </div>
            </Suspense>
          </PreviewErrorBoundary>
        ) : (
          placeholder
        )}
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-preview-border px-4 py-2.5">
        <p className="min-w-0 text-sm font-medium">
          {item.title} <span className="font-normal text-muted-foreground">{item.english}</span>
        </p>
        <span className="shrink-0 text-xs text-muted-foreground">
          {item.origin === "blocos" ? "Blocos" : "shadcn/ui"}
          {item.examples > 0 && ` · +${item.examples}`}
        </span>
      </div>
      <Link
        href={`/componentes/${item.id}`}
        prefetch={false}
        aria-label={`Ver ${item.title}`}
        className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      />
    </div>
  );
}
