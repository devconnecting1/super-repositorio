"use client";

import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { cn } from "cn";

import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@blocos/blocks-ui/components/empty";
import { Skeleton } from "@blocos/blocks-ui/components/skeleton";

import { blockCategories, type CategoryFilter } from "@/features/filters/block-categories";
import { BlockFilters } from "@/features/filters/block-filters";
import { updateCategory, useCategoryFilter } from "@/features/filters/use-category-filter";
import type { GalleryBlock } from "@/features/gallery/types";

const columnSpans = {
  1: "col-span-1",
  2: "@min-[38rem]/gallery:col-span-2",
  3: "@min-[38rem]/gallery:col-span-2 @min-[58rem]/gallery:col-span-3",
} as const;

const galleryGridClassName =
  "grid grid-flow-dense grid-cols-1 gap-3 @min-[38rem]/gallery:auto-rows-[calc(var(--spacing)*63+var(--caption-height))] @min-[38rem]/gallery:grid-cols-2 @min-[58rem]/gallery:grid-cols-3 [--caption-height:--spacing(13)]";

const filteredCategoryValues = blockCategories
  .filter((category) => category.value !== "all")
  .map((category) => category.value);
// Run before the fallback's content is parsed so filtered URLs never paint the default gallery.
// The script is a fixed string: the categories reach it through the parent's data-categories attribute.
const initializeGalleryFallback = `(()=>{const root=document.currentScript.parentElement;const values=new URLSearchParams(window.location.search).getAll("category");if(values.length===1&&root.dataset.categories.split(" ").includes(values[0]))root.setAttribute("data-filtered","")})()`;

type GalleryContentProps = {
  blocks: (Pick<GalleryBlock, "id" | "title" | "category" | "colSpan" | "rowSpan"> & {
    preview: ReactNode;
  })[];
};

export function GalleryContent({ blocks }: GalleryContentProps) {
  return (
    <div className="@container/gallery flex min-w-0 flex-1 flex-col gap-6">
      <div className="sticky top-0 z-10 -mx-6 flex items-center bg-background px-6 py-3 sm:-mx-8 sm:px-8 lg:top-8 lg:mx-0 lg:px-0 lg:py-0 lg:before:absolute lg:before:inset-x-0 lg:before:-top-8 lg:before:h-8 lg:before:bg-background lg:after:absolute lg:after:inset-x-0 lg:after:top-full lg:after:h-6 lg:after:bg-background">
        <Suspense
          fallback={
            <BlockFilters onCategoryChange={updateCategory}>
              <span aria-hidden="true" className="ml-auto w-16 shrink-0" />
            </BlockFilters>
          }
        >
          <GalleryFilters blocks={blocks} />
        </Suspense>
      </div>
      <div id="block-results" className="flex flex-1 flex-col">
        <Suspense fallback={<InitialGallery blocks={blocks} />}>
          <FilteredGalleryResults blocks={blocks} />
        </Suspense>
      </div>
    </div>
  );
}

function InitialGallery({ blocks }: GalleryContentProps) {
  return (
    <div className="group/gallery-fallback" data-categories={filteredCategoryValues.join(" ")}>
      <script dangerouslySetInnerHTML={{ __html: initializeGalleryFallback }} />
      <div className="group-data-filtered/gallery-fallback:hidden">
        <GalleryResults blocks={blocks} category="all" />
      </div>
      <div className="hidden group-data-filtered/gallery-fallback:block">
        <GallerySkeleton />
      </div>
    </div>
  );
}

function GallerySkeleton() {
  return (
    <div className="min-w-0" aria-busy="true" aria-label="Carregando blocos">
      <div className={cn(galleryGridClassName, "**:data-[slot=skeleton]:bg-preview")} aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-[calc(var(--spacing)*64+var(--caption-height))] w-full rounded-none motion-reduce:animate-none @min-[38rem]/gallery:h-full"
          />
        ))}
      </div>
      <p className="sr-only" role="status">
        Carregando blocos.
      </p>
    </div>
  );
}

function GalleryFilters({ blocks }: GalleryContentProps) {
  const [category, setCategory] = useCategoryFilter();
  const count = category === "all" ? blocks.length : blocks.filter((block) => block.category === category).length;
  return (
    <BlockFilters category={category} onCategoryChange={setCategory}>
      <p className="ml-auto shrink-0 text-[15px] font-[450] whitespace-nowrap text-muted-foreground tabular-nums">
        {count} {count === 1 ? "bloco" : "blocos"}
      </p>
    </BlockFilters>
  );
}

function FilteredGalleryResults({ blocks }: GalleryContentProps) {
  const [category] = useCategoryFilter();
  return <GalleryResults blocks={blocks} category={category} />;
}

function GalleryResults({ blocks, category }: GalleryContentProps & { category: CategoryFilter }) {
  const visibleBlocks = category === "all" ? blocks : blocks.filter((block) => block.category === category);

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {visibleBlocks.length === 0
          ? "Nenhum bloco nesta categoria."
          : visibleBlocks.length === 1
            ? "1 bloco encontrado."
            : `${visibleBlocks.length} blocos encontrados.`}
      </p>
      {visibleBlocks.length > 0 ? (
        <div className={galleryGridClassName}>
          {visibleBlocks.map((block) => (
            <div
              key={block.id}
              className={cn(
                "grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] @min-[38rem]/gallery:row-span-(--preview-row-span)",
                columnSpans[block.colSpan],
              )}
              style={{ "--preview-row-span": block.rowSpan } as CSSProperties}
            >
              {block.preview}
              <BlockCaption id={block.id} title={block.title} />
            </div>
          ))}
        </div>
      ) : (
        <Empty className="min-h-72 **:data-[slot=empty-description]:text-sm **:data-[slot=empty-description]:leading-relaxed **:data-[slot=empty-title]:text-2xl **:data-[slot=empty-title]:font-light">
          <EmptyHeader className="max-w-md gap-1.5">
            <EmptyTitle>Nenhum bloco nesta categoria</EmptyTitle>
            <EmptyDescription>Estamos trabalhando para adicionar blocos em todas as categorias.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </>
  );
}

// O mesmo rodapé dos cartões de Componentes: nome, nome usado na instalação e origem.
function BlockCaption({ id, title }: Pick<GalleryBlock, "id" | "title">) {
  return (
    <div className="relative flex h-(--caption-height) items-center justify-between gap-3 border-t border-preview-border bg-preview px-4">
      <p className="line-clamp-2 min-w-0 text-sm/5 font-medium">
        {title} <span className="font-normal whitespace-nowrap text-muted-foreground">{id}</span>
      </p>
      <span className="shrink-0 text-xs text-muted-foreground">Blocos</span>
      {/* Clique com o mouse abre o bloco; teclado e leitor de tela já usam o link da prévia. */}
      <Link href={`/blocks/${id}`} prefetch={false} tabIndex={-1} aria-hidden="true" className="absolute inset-0" />
    </div>
  );
}
