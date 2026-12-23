"use client";

import Link from "next/link";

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
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { MODULES } from "@/data/modules";
import { useMe } from "@/lib/profile-choice.client";
import { useSegment } from "@/lib/segment-choice.client";
import { type NavGroup, sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { SupportCard } from "./support-card";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.values.sidebar_variant,
      sidebarCollapsible: s.values.sidebar_collapsible,
      isSynced: s.isSynced,
    })),
  );

  const segment = useSegment();
  const me = useMe();
  // Os módulos do ramo escolhido entram antes do menu de sempre.
  const segmentGroup: NavGroup = {
    id: 0,
    label: segment.id === "outro" ? "Seu negócio" : `Seu ramo: ${segment.name}`,
    items: segment.menu.slice(1).map((name) => {
      const url = MODULES[name]?.url;
      return {
        id: `ramo-${name}`,
        title: name,
        icon: MODULES[name]?.icon,
        url: url ?? "/dashboard/coming-soon",
        disabled: !url,
        badge: url ? undefined : "soon",
      };
    }),
  };

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link prefetch={false} href="/dashboard/crm">
                <AppLogo />
                <span className="text-base font-semibold">{APP_CONFIG.name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={[segmentGroup, ...sidebarItems]} />
      </SidebarContent>
      <SidebarFooter>
        <SupportCard />
        <NavUser user={me} />
      </SidebarFooter>
    </Sidebar>
  );
}
