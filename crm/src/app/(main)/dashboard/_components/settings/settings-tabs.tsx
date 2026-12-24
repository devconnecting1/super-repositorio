"use client";

import { useEffect, useRef } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";

import { isSettingsPath } from "@/lib/settings";
import { settingsItems } from "@/navigation/sidebar/settings-items";

/** No celular o menu lateral fica escondido: as seções de Configurações aparecem também aqui em cima. */
export function SettingsTabs() {
  const pathname = usePathname();
  const active = useRef<HTMLAnchorElement>(null);

  // A seção aberta fica à vista, mesmo quando é uma das últimas da fila.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda de novo a cada troca de tela
  useEffect(() => {
    const link = active.current;
    const row = link?.parentElement;
    if (link && row) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.clientWidth) / 2;
  }, [pathname]);

  if (!isSettingsPath(pathname)) return null;

  return (
    <nav aria-label="Seções de Configurações" className="relative mb-4 md:hidden">
      <div className="no-scrollbar scroll-fade-x relative flex gap-1.5 overflow-x-auto pb-1">
        {settingsItems
          .flatMap((group) => group.items)
          .map((item) => {
            const current = pathname === item.url || pathname.startsWith(`${item.url}/`);
            return (
              <Link
                key={item.id}
                ref={current ? active : undefined}
                href={item.url}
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
