import { type ReactNode, Suspense } from "react";

import { cookies } from "next/headers";

import { cn } from "cn";

import { AppSidebar } from "@/app/(main)/dashboard/_components/sidebar/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DEVELOPER_SEGMENT } from "@/data/segments";
import { users } from "@/data/users";
import { AccountProvider } from "@/lib/account-provider";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { ADMIN_MENU_COOKIE, readAdminMenu } from "@/lib/admin-menu";
import { getInvoiceDays, getTrialState } from "@/server/billing/state";
import { getPreference } from "@/server/server-actions";
import { getPresentation, requireAccount } from "@/server/session";

import { AdminBar } from "./_components/admin-bar";
import { BillingGate } from "./_components/billing-gate";
import { AccountSwitcher } from "./_components/header/account-switcher";
import { ContactMenu } from "./_components/header/contact-menu";
import { NotificationBellLoading } from "./_components/header/notification-bell";
import { Notifications } from "./_components/header/notifications";
import { SearchDialog } from "./_components/header/search-dialog";
import { ThemeSwitcher } from "./_components/header/theme-switcher";
import { ModuleGate } from "./_components/module-gate";
import { PresentationBar } from "./_components/presentation-bar";
import { SampleNotice } from "./_components/sample-notice";
import { TrialNotice } from "./_components/trial-notice";

export default async function Layout({
  children,
  configuracoes,
}: Readonly<{
  children: ReactNode;
  /** A janela de Configurações, aberta por cima da tela atual (pasta @configuracoes). */
  configuracoes: ReactNode;
}>) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const presenting = await getPresentation();
  // Na apresentação o menu é o que o cliente veria.
  const isAdmin = !presenting && isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
  const [variant, collapsible, account, overdueDays, { trial, samples }] = await Promise.all([
    getPreference("sidebar_variant"),
    getPreference("sidebar_collapsible"),
    requireAccount(),
    getInvoiceDays(),
    getTrialState(),
  ]);

  const adminMenu = readAdminMenu(cookieStore.get(ADMIN_MENU_COOKIE)?.value, account.segment === DEVELOPER_SEGMENT);

  // As duas visões especiais têm um aviso fixo no topo.
  const hasTopBar = presenting !== null || isAdmin;

  return (
    <AccountProvider account={account} adminView={isAdmin}>
      <SidebarProvider
        defaultOpen={defaultOpen}
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 68)",
          } as React.CSSProperties
        }
      >
        <AppSidebar variant={variant} collapsible={collapsible} isAdmin={isAdmin} adminMenu={adminMenu} />
        <SidebarInset
          className={cn(
            "[html[data-content-layout=centered]_&>*]:mx-auto",
            "[html[data-content-layout=centered]_&>*]:w-full",
            "[html[data-content-layout=centered]_&>*]:max-w-screen-2xl",
            "peer-data-[variant=inset]:border",
            // As telas de altura cheia descontam também o aviso do topo.
            hasTopBar ? "[--dashboard-header-height:--spacing(22)]" : "[--dashboard-header-height:--spacing(12)]",
            "min-w-0 overflow-x-clip",
          )}
        >
          {presenting && <PresentationBar segment={presenting} />}
          {isAdmin && <AdminBar />}
          <header
            className={cn(
              "flex h-12 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12",
              // Handle sticky navbar style with conditional classes so blur, background, z-index, and rounded corners remain consistent across all SidebarVariant layouts.
              "[html[data-navbar-style=sticky]_&]:bg-background/50 [html[data-navbar-style=sticky]_&]:sticky [html[data-navbar-style=sticky]_&]:top-0 [html[data-navbar-style=sticky]_&]:z-50 [html[data-navbar-style=sticky]_&]:overflow-hidden [html[data-navbar-style=sticky]_&]:rounded-t-[inherit] [html[data-navbar-style=sticky]_&]:backdrop-blur-md",
              hasTopBar && "[html[data-navbar-style=sticky]_&]:top-10",
            )}
          >
            <div className="flex w-full items-center justify-between px-4 lg:px-6">
              <div className="flex items-center gap-1 lg:gap-2">
                <SidebarTrigger className="-ml-1" />
                <Separator
                  orientation="vertical"
                  className="mx-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
                />
                <SearchDialog isAdmin={isAdmin} adminMenu={adminMenu} />
              </div>
              <div className="flex items-center gap-2">
                <ThemeSwitcher />
                <Suspense fallback={<NotificationBellLoading />}>
                  <Notifications />
                </Suspense>
                <ContactMenu />
                <AccountSwitcher users={users} />
              </div>
            </div>
          </header>
          {/* Pages can set data-content-padding="false" to render full-bleed app layouts. */}
          <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden p-4 has-data-[content-padding=false]:p-0 md:p-6 md:has-data-[content-padding=false]:p-0">
            <BillingGate overdueDays={overdueDays} trial={trial}>
              <TrialNotice trial={trial} samples={samples && account.role === "owner"} />
              <SampleNotice />
              <ModuleGate>{children}</ModuleGate>
            </BillingGate>
          </div>
        </SidebarInset>
        {configuracoes}
      </SidebarProvider>
    </AccountProvider>
  );
}
