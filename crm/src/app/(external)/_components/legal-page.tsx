import type { ReactNode } from "react";

import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/config/app-config";

import styles from "../landing.module.css";
import { Footer } from "./footer";
import { LandingHeader } from "./landing-header";

/** Data da última mudança na Política de Privacidade ou nos Termos de Uso. */
const UPDATED = { iso: "2026-12-25", label: "25 de dezembro de 2026" };

/** Moldura das páginas de texto: o mesmo topo, rodapé e cores da página inicial. */
export function LegalPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <main className={`${styles.landing} bg-background text-foreground min-h-screen`} data-landing-page>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 md:p-8">
        <LandingHeader />
        <article className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h1 className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl">{title}</h1>
            <p className="text-muted-foreground text-xs">
              Atualizado em <time dateTime={UPDATED.iso}>{UPDATED.label}</time>
            </p>
            <p className="text-muted-foreground text-sm leading-6 sm:text-base">{intro}</p>
          </div>
          {children}
        </article>
        <Separator />
        <Footer />
      </div>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="text-muted-foreground flex flex-col gap-3 text-sm leading-6">
      <h2 className="text-foreground text-base font-medium tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5">{children}</ul>;
}

/** Nome em destaque no começo de um item. */
export function Term({ children }: { children: ReactNode }) {
  return <strong className="text-foreground font-medium">{children}</strong>;
}

export function WhatsAppLink({ children = "WhatsApp" }: { children?: ReactNode }) {
  return (
    <a
      href={APP_CONFIG.whatsapp}
      target="_blank"
      rel="noreferrer"
      className="text-foreground underline underline-offset-4"
    >
      {children}
    </a>
  );
}
