"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ArrowLeft, Settings } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { AppLogo } from "@/components/app-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { MODULES } from "@/data/modules";
import { clientMenu, segmentMenu } from "@/lib/access";
import { useMe } from "@/lib/profile-choice.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { isSettingsPath, PROFILE_PATH } from "@/lib/settings";
import { settingsItems } from "@/navigation/sidebar/settings-items";
import { type NavGroup, sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { FeedbackButton } from "./feedback-button";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { SupportCard } from "./support-card";

function toNavItem(name: string) {
  const url = MODULES[name]?.url;
  return {
    id: `segmento-${name}`,
    title: name,
    icon: MODULES[name]?.icon,
    url: url ?? "/dashboard/coming-soon",
    disabled: !url,
    badge: url ? undefined : ("soon" as const),
  };
}

export function AppSidebar({
  isAdmin,
  ...props
}: React.ComponentProps<typeof Sidebar> & { readonly isAdmin: boolean }) {
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.values.sidebar_variant,
      sidebarCollapsible: s.values.sidebar_collapsible,
      isSynced: s.isSynced,
    })),
  );

  const segment = useSegment();
  const teamSize = useTeamSize();
  const me = useMe();
  // Em Configurações o menu mostra só as seções dela, com a volta para o sistema.
  const inSettings = isSettingsPath(usePathname());

  // Cliente vê só o que é do segmento e funciona; o administrador vê os módulos do segmento e o menu completo.
  const menu = (isAdmin ? segmentMenu : clientMenu)(segment, teamSize);
  const segmentGroup: NavGroup = {
    id: 0,
    label: segment.id === "outro" ? "Seu negócio" : `Seu segmento: ${segment.name}`,
    items: (isAdmin ? menu.core.slice(1) : menu.core).map(toNavItem),
  };
  const groups: NavGroup[] = isAdmin
    ? [segmentGroup, ...sidebarItems]
    : [
        segmentGroup,
        { id: 1, label: "Também inclui", items: menu.extras.map(toNavItem) },
        {
          id: 2,
          label: "Conta",
          items: [{ id: "settings", title: "Configurações", icon: Settings, url: PROFILE_PATH }],
        },
      ];

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link prefetch={false} href="/dashboard/default">
                <AppLogo />
                <span className="text-base font-semibold">{APP_CONFIG.name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {inSettings ? <NavMain items={settingsItems} action={<BackToApp />} /> : <NavMain items={groups} />}
      </SidebarContent>
      <SidebarFooter>
        <SupportCard />
        <FeedbackButton />
        <NavUser user={me} isAdmin={isAdmin} />
      </SidebarFooter>
    </Sidebar>
  );
}

/** No topo de Configurações, no lugar do "Criar rápido". */
function BackToApp() {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip="Voltar ao sistema" className="border">
          <Link prefetch={false} href="/dashboard/default" onClick={() => setOpenMobile(false)}>
            <ArrowLeft />
            <span>Voltar ao sistema</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
