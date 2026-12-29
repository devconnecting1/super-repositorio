import Link from "next/link";

import { MessageCircle } from "lucide-react";

import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";

import { LandingThemeSwitcher } from "../../_components/landing-theme-switcher";
import { NOTIFY_LINK } from "../contact";

const SECTIONS = [
  { href: "#canais", label: "Canais" },
  { href: "#recursos", label: "Recursos" },
  { href: "#perguntas", label: "Perguntas" },
];

const linkStyle = "text-muted-foreground hover:text-foreground py-1 text-sm";

export function BalcaoHeader() {
  return (
    <header className="flex items-center justify-between gap-4">
      <Link
        className="inline-flex items-center gap-2 text-base font-medium tracking-tight"
        href="/balcao"
        aria-label="Início do SIGRA Balcão"
        prefetch={false}
      >
        <AppLogo className="size-5 shrink-0" />
        <span className="whitespace-nowrap">SIGRA Balcão</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-4">
        <nav aria-label="Seções da página" className="hidden items-center gap-4 md:flex">
          {SECTIONS.map((section) => (
            <a key={section.href} href={section.href} className={linkStyle}>
              {section.label}
            </a>
          ))}
        </nav>
        <LandingThemeSwitcher />
        <Button asChild size="sm">
          <a href={NOTIFY_LINK} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden data-icon="inline-start" />
            <span className="sm:hidden">Me avise</span>
            <span className="max-sm:hidden">Quero ser avisado</span>
          </a>
        </Button>
      </div>
    </header>
  );
}
