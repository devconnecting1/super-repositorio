"use client";

import { cn } from "cn";
import { useEffect, useState, type RefObject } from "react";

export type TocItem = { id: string; title: string; level?: 2 | 3 };

export type TableOfContentsProps = {
  items: TocItem[];
  title?: string;
  /** Área com rolagem própria. Sem ela, vale a rolagem da página. */
  rootRef?: RefObject<HTMLElement | null>;
  className?: string;
};

export function TableOfContents({ items, title = "Nesta página", rootRef, className }: TableOfContentsProps) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = items.find((item) => visible.has(item.id));
        if (first) setActive(first.id);
      },
      { root: rootRef?.current ?? null, rootMargin: "0px 0px -60% 0px" },
    );
    for (const item of items) {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [items, rootRef]);

  return (
    <nav aria-label={title} className={cn("text-sm", className)}>
      <p className="mb-2 font-medium">{title}</p>
      <ul className="border-l">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              className={cn(
                "-ml-px block border-l py-1 pl-3 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=location]:border-foreground aria-[current=location]:text-foreground",
                item.level === 3 && "pl-6",
              )}
            >
              {item.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
