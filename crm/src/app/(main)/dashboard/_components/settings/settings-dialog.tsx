"use client";

import { type ReactNode, useEffect, useRef } from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { cn } from "cn";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Trial } from "@/lib/billing";
import { settingsItems } from "@/navigation/sidebar/settings-items";

import { BillingGate } from "../billing-gate";
import { SettingsTabs } from "./settings-tabs";
import { useSettingsGroups } from "./use-settings-groups";

const HOME_PATH = "/dashboard/default";

function sectionOf(pathname: string) {
  return settingsItems
    .flatMap((group) => group.items)
    .find((item) => pathname === item.url || pathname.startsWith(`${item.url}/`));
}

/**
 * A janela de Configurações, por cima da tela em que a pessoa estava. Cada seção tem o próprio endereço.
 * No computador, o menu fica ao lado; no celular, a janela ocupa a tela toda e o menu vira uma fila no alto.
 */
export function SettingsDialog({
  overdueDays,
  trial,
  children,
}: {
  overdueDays: number;
  trial: Trial | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const section = sectionOf(pathname);
  const groups = useSettingsGroups();
  // Se a pessoa veio de outra tela do painel, fechar volta para ela; se abriu o endereço direto, vai para o Início.
  const cameFromPanel = useRef<boolean>(false);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionOf(pathname)) cameFromPanel.current = true;
    // Cada seção começa do alto.
    else body.current?.scrollTo({ top: 0 });
  }, [pathname]);

  if (!section) return null;

  function close() {
    if (cameFromPanel.current) router.back();
    else router.replace(HOME_PATH);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex h-dvh w-screen max-w-none flex-row gap-0 overflow-hidden rounded-none p-0 sm:max-w-none",
          "md:h-[min(46rem,calc(100dvh-3rem))] md:w-[min(70rem,calc(100vw-3rem))] md:rounded-xl",
        )}
        // O aviso que aparece no canto fica fora da janela: tocar nele não a fecha.
        onInteractOutside={(event) => {
          if ((event.target as Element).closest("[data-sonner-toaster]")) event.preventDefault();
        }}
        // O foco vai para a janela, não para um campo: no celular o teclado não sobe sozinho.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <nav
          aria-label="Seções de Configurações"
          className="bg-muted/40 hidden w-56 shrink-0 flex-col gap-5 overflow-y-auto border-r p-3 md:flex"
        >
          {groups.map((group) => (
            <div key={group.id} className="flex flex-col gap-1">
              <p className="text-muted-foreground px-2 text-xs font-medium">{group.label}</p>
              {group.items.map((item) => (
                <Link
                  key={item.id}
                  href={item.url}
                  replace
                  scroll={false}
                  prefetch={false}
                  aria-current={item.id === section.id ? "page" : undefined}
                  className={cn(
                    "focus-visible:ring-ring/50 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm outline-none focus-visible:ring-3",
                    item.id === section.id ? "bg-background font-medium shadow-xs" : "hover:bg-muted",
                  )}
                >
                  {item.icon && <item.icon aria-hidden className="size-4 shrink-0" />}
                  {item.title}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex items-start justify-between gap-4 border-b px-4 py-3 md:px-6">
            <div className="flex min-w-0 flex-col gap-1">
              <DialogTitle className="text-xl leading-tight font-normal tracking-tight">{section.title}</DialogTitle>
              <DialogDescription>{section.description}</DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="ghost" size="icon" className="shrink-0">
                <X aria-hidden />
                <span className="sr-only">Fechar</span>
              </Button>
            </DialogClose>
          </header>
          <SettingsTabs />
          <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-6">
            <div className="divide-y pb-[env(safe-area-inset-bottom)]">
              <BillingGate overdueDays={overdueDays} trial={trial} inDialog>
                {children}
              </BillingGate>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
