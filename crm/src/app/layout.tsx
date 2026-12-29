import type { ReactNode } from "react";

import type { Metadata, Viewport } from "next";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { APP_CONFIG } from "@/config/app-config";
import { fontVars } from "@/lib/fonts/registry";
import { PREFERENCE_DEFAULTS } from "@/lib/preferences/preferences-config";
import { STATUS_BAR_COLORS } from "@/lib/status-bar";
import { InstallBootScript } from "@/scripts/install-boot";
import { ThemeBootScript } from "@/scripts/theme-boot";
import { PreferencesStoreProvider } from "@/stores/preferences/preferences-provider";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(APP_CONFIG.url),
  applicationName: APP_CONFIG.name,
  authors: [{ name: "Matheus Moraes", url: "https://host-matheus-moraes.vercel.app" }],
  title: { default: APP_CONFIG.meta.title, template: `%s | ${APP_CONFIG.name}` },
  description: APP_CONFIG.meta.description,
  openGraph: {
    type: "website",
    siteName: APP_CONFIG.name,
    locale: "pt_BR",
  },
  twitter: {
    card: "summary_large_image",
  },
  // Código do Search Console, para confirmar ao Google que o site é seu. Sem a variável, nada aparece.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  // No iPhone, o ícone da tela inicial abre sem a barra do Safari.
  appleWebApp: { capable: true, title: APP_CONFIG.name, statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: STATUS_BAR_COLORS.light };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const { theme_mode, theme_preset, content_layout, navbar_style, sidebar_variant, sidebar_collapsible, font } =
    PREFERENCE_DEFAULTS;
  return (
    <html
      lang="pt-BR"
      data-theme-mode={theme_mode}
      data-theme-preset={theme_preset}
      data-content-layout={content_layout}
      data-navbar-style={navbar_style}
      data-sidebar-variant={sidebar_variant}
      data-sidebar-collapsible={sidebar_collapsible}
      data-font={font}
      suppressHydrationWarning
    >
      <head>
        {/* Applies theme and layout preferences on load to avoid flicker and unnecessary server rerenders. */}
        <ThemeBootScript />
        <InstallBootScript />
      </head>
      <body className={`${fontVars} min-h-dvh antialiased`}>
        <TooltipProvider>
          <PreferencesStoreProvider initialValues={PREFERENCE_DEFAULTS}>
            {children}
            <Toaster />
          </PreferencesStoreProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
