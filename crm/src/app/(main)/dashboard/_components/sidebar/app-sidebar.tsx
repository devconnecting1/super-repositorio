"use client";

import Link from "next/link";

import { CreditCard, Plug, UserRound } from "lucide-react";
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
import { clientMenu, segmentMenu } from "@/lib/access";
import { BILLING_PATH } from "@/lib/billing";
import { INTEGRATIONS_PATH } from "@/lib/google";
import { useMe } from "@/lib/profile-choice.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { type NavGroup, sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";
import { SupportCard } from "./support-card";

function toNavItem(name: string) {
  const url = MODULES[name]?.url;
  return {
    id: `ramo-${name}`,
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

  // Cliente vê só o que é do ramo e funciona; o administrador vê os módulos do ramo e o menu completo.
  const menu = (isAdmin ? segmentMenu : clientMenu)(segment, teamSize);
  const segmentGroup: NavGroup = {
    id: 0,
    label: segment.id === "outro" ? "Seu negócio" : `Seu ramo: ${segment.name}`,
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
          items: [
            { id: "profile", title: "Perfil", icon: UserRound, url: "/dashboard/profile" },
            { id: "subscription", title: "Assinatura", icon: CreditCard, url: BILLING_PATH },
            { id: "integrations", title: "Integrações", icon: Plug, url: INTEGRATIONS_PATH },
          ],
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
        <NavMain items={groups} />
      </SidebarContent>
      <SidebarFooter>
        <SupportCard />
        <NavUser user={me} isAdmin={isAdmin} />
      </SidebarFooter>
    </Sidebar>
  );
}
