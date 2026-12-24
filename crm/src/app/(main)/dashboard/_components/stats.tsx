// Peças das telas com os dados da empresa: número em destaque, barras e lista vazia.
import type { ReactNode } from "react";

import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

export function StatCard({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const content = (
    <Card className="h-full py-4">
      <CardContent className="flex flex-col gap-1 px-4">
        <span className="text-muted-foreground text-xs">{label}</span>
        <span className="text-2xl tabular-nums">{value}</span>
        {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
      </CardContent>
    </Card>
  );
  if (!href) return content;
  return (
    <Link
      href={href}
      prefetch={false}
      className="focus-visible:ring-ring/50 rounded-xl outline-none focus-visible:ring-3"
    >
      {content}
    </Link>
  );
}

export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="text-3xl leading-none font-normal tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function EmptyList({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">{children}</p>;
}

export interface Bar {
  label: string;
  value: number;
  /** O que aparece ao lado da barra; sem ele, o número. */
  text?: string;
}

/** Barras deitadas, proporcionais ao maior valor. */
export function Bars({ items }: { items: Bar[] }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.label} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{item.label}</span>
            <span className="tabular-nums">{item.text ?? item.value}</span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full" aria-hidden>
            <div className="bg-primary h-full rounded-full" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
