import Link from "next/link";

import { AppLogo } from "@/components/app-logo";
import { APP_CONFIG } from "@/config/app-config";

import { LandingThemeSwitcher } from "./landing-theme-switcher";

export function LandingHeader() {
  return (
    <header className="flex items-start justify-between gap-4 sm:items-center sm:gap-6">
      <Link
        className="inline-flex items-center gap-2 text-base font-medium tracking-tight"
        href="/"
        aria-label={`Início do ${APP_CONFIG.name}`}
        prefetch={false}
      >
        <AppLogo className="size-4 shrink-0" />
        <span>{APP_CONFIG.name}</span>
      </Link>
      <div className="flex items-center gap-4">
        <Link href="/precos" prefetch={false} className="text-muted-foreground hover:text-foreground py-1 text-sm">
          Planos
        </Link>
        <LandingThemeSwitcher />
      </div>
    </header>
  );
}
