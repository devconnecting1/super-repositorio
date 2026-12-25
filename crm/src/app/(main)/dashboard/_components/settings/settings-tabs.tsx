"use client";

import { useEffect, useRef } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";

import { useSettingsGroups } from "./use-settings-groups";

/** No celular a janela de Configurações não tem menu ao lado: as seções ficam numa fila no alto. */
export function SettingsTabs() {
  const pathname = usePathname();
  const active = useRef<HTMLAnchorElement>(null);
  const groups = useSettingsGroups();

  // A seção aberta fica à vista, mesmo quando é uma das últimas da fila.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda de novo a cada troca de tela
  useEffect(() => {
    const link = active.current;
    const row = link?.parentElement;
    if (link && row) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.clientWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Seções de Configurações" className="relative border-b px-4 py-2 md:hidden">
      <div className="no-scrollbar scroll-fade-x relative flex gap-1.5 overflow-x-auto">
        {groups
          .flatMap((group) => group.items)
          .map((item) => {
            const current = pathname === item.url || pathname.startsWith(`${item.url}/`);
            return (
              <Link
                key={item.id}
                ref={current ? active : undefined}
                href={item.url}
                replace
                scroll={false}
                prefetch={false}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap",
                  current ? "bg-primary text-primary-foreground border-primary" : "text-muted-foreground",
                )}
              >
                {item.title}
              </Link>
            );
          })}
      </div>
    </nav>
  );
}
