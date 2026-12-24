"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { cn } from "cn";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** O mesmo formato que uma consulta do Supabase devolve. */
export type ListPage<T> = { data: T[] | null; error: { message: string } | null };

export type InfiniteListProps<T> = {
  /**
   * Busca os itens de `from` a `to` (inclusive). Com o Supabase:
   * `(from, to) => supabase.from("clientes").select("id, nome").order("nome").range(from, to)`
   */
  loadPage: (from: number, to: number) => PromiseLike<ListPage<T>>;
  renderItem: (item: T) => ReactNode;
  getKey: (item: T) => string | number;
  /** Nome da lista para leitores de tela. */
  label: string;
  pageSize?: number;
  emptyMessage?: string;
  /** Classe com a altura da lista. Padrão: `h-72`. */
  className?: string;
};

/** Para recomeçar do zero (um filtro novo, por exemplo), mude a `key` do componente. */
export function InfiniteList<T>({
  loadPage,
  renderItem,
  getKey,
  label,
  pageSize = 20,
  emptyMessage = "Nada por aqui ainda.",
  className,
}: InfiniteListProps<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "done">("idle");
  const viewport = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  async function load() {
    if (busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const { data, error } = await loadPage(items.length, items.length + pageSize - 1);
      if (error) throw new Error(error.message);
      const page = data ?? [];
      setItems((current) => [...current, ...page]);
      setStatus(page.length < pageSize ? "done" : "idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }

  // A função mais recente, para o observador não usar uma antiga.
  const latestLoad = useRef(load);
  useEffect(() => {
    latestLoad.current = load;
  });

  useEffect(() => {
    if (status !== "idle" || !sentinel.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void latestLoad.current();
      },
      { root: viewport.current, rootMargin: "120px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [status, items.length]);

  return (
    <div
      ref={viewport}
      data-slot="infinite-list"
      tabIndex={0}
      role="region"
      aria-label={label}
      className={cn(
        "h-72 w-full overflow-y-auto rounded-xl border bg-card focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <ul aria-busy={status === "loading"} className="divide-y">
        {items.map((item) => (
          <li key={getKey(item)} className="px-4 py-2.5 text-sm">
            {renderItem(item)}
          </li>
        ))}
      </ul>
      <div
        ref={sentinel}
        className="flex min-h-12 items-center justify-center gap-2 px-4 py-2 text-sm text-muted-foreground"
      >
        {status === "loading" && (
          <>
            <Spinner aria-label="Carregando" /> Carregando
          </>
        )}
        {status === "error" && (
          <>
            <span role="alert">Não deu para carregar.</span>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Tentar de novo
            </Button>
          </>
        )}
        {status === "idle" && (
          <Button variant="ghost" size="sm" onClick={() => void load()}>
            Carregar mais
          </Button>
        )}
        {status === "done" && <span role="status">{items.length === 0 ? emptyMessage : "Fim da lista"}</span>}
      </div>
    </div>
  );
}
