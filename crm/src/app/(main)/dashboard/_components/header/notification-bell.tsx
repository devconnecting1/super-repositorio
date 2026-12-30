"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "cn";
import { Bell, CircleCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";

export interface BellView {
  /** O número em cima do sininho. */
  count: number;
  sections: {
    id: string;
    title: string;
    urgent?: boolean;
    /** Quantos ficaram de fora da lista. */
    rest: number;
    items: { key: string; title: string; detail?: string; href: string }[];
  }[];
  /** Quantos cadastros estão sem retorno: entram só contados. */
  stale?: number;
  /** Um recado no lugar da lista. */
  note?: { text: string; href?: string };
}

const HOME = "/dashboard/default";

/** Passado este tempo, abrir o sininho lê de novo: o app instalado fica aberto o dia todo. */
const FRESH_FOR = 60_000;

const ROW = "hover:bg-muted focus-visible:ring-ring/50 block rounded-md px-2 py-1.5 outline-none focus-visible:ring-3";

export function NotificationBell({ count, sections, stale = 0, note, readAt }: BellView & { readAt: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const label = count > 0 ? `Notificações: ${count} pedindo atenção` : "Notificações";

  function change(next: boolean) {
    setOpen(next);
    if (next && Date.now() - readAt > FRESH_FOR) router.refresh();
  }

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <Button size="icon" aria-label={label} className="relative">
          <Bell />
          {count > 0 && (
            <span
              aria-hidden
              className="bg-destructive ring-background absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium text-white tabular-nums ring-2"
            >
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={8} className="w-80 max-w-[calc(100vw-1rem)] gap-1">
        <PopoverTitle className="px-2 pt-1">Notificações</PopoverTitle>
        <div className="max-h-[min(24rem,60svh)] overflow-y-auto">
          {note &&
            (note.href ? (
              <Link href={note.href} prefetch={false} onClick={close} className={cn(ROW, "underline")}>
                {note.text}
              </Link>
            ) : (
              <p className="text-muted-foreground px-2 py-1.5">{note.text}</p>
            ))}
          {!note && sections.length === 0 && (
            <p className="text-muted-foreground flex items-center gap-2 px-2 py-3">
              <CircleCheck aria-hidden className="text-primary size-4 shrink-0" />
              Nada atrasado nem para hoje.
            </p>
          )}
          {sections.map((section) => (
            <section key={section.id} aria-label={section.title} className="py-1">
              <h3
                className={cn(
                  "px-2 py-1 text-xs font-medium",
                  section.urgent ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {section.title}
              </h3>
              <ul>
                {section.items.map((item) => (
                  <li key={item.key}>
                    <Link href={item.href} prefetch={false} onClick={close} className={ROW}>
                      <span className="block truncate font-medium">{item.title}</span>
                      {item.detail && (
                        <span className="text-muted-foreground block truncate text-xs">{item.detail}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
              {section.rest > 0 && (
                <p className="text-muted-foreground px-2 py-1 text-xs">E mais {section.rest} no Início.</p>
              )}
            </section>
          ))}
        </div>
        {!note && (
          <Link href={HOME} prefetch={false} onClick={close} className={cn(ROW, "border-t text-center text-xs")}>
            {stale > 0 ? `${stale} sem retorno · Ver no Início` : "Abrir o Início"}
          </Link>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Enquanto os avisos carregam, o botão já fica no lugar. */
export function NotificationBellLoading() {
  return (
    <Button size="icon" aria-label="Carregando as notificações" disabled>
      <Bell />
    </Button>
  );
}
