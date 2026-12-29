"use client";

import Link from "next/link";

import { Settings } from "lucide-react";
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
import type { Segment } from "@/data/segments";
import { clientMenu, segmentMenu } from "@/lib/access";
import { useAccount } from "@/lib/account-context.client";
import type { AdminMenu } from "@/lib/admin-menu";
import { useMe } from "@/lib/profile-choice.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { PROFILE_PATH } from "@/lib/settings";
import { chosenGroups, type NavGroup } from "@/navigation/sidebar/sidebar-items";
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

function segmentLabel(segment: Segment) {
  if (segment.internal) return segment.name;
  return segment.id === "outro" ? "Seu negócio" : `Seu segmento: ${segment.name}`;
}

const SETTINGS_GROUP: NavGroup = {
  id: 6,
  label: "Conta",
  items: [{ id: "settings", title: "Configurações", icon: Settings, url: PROFILE_PATH }],
};

/**
 * O menu completo do administrador, sem os grupos que ele escondeu. No segmento do desenvolvedor, as telas de
 * administrador sobem e não repetem.
 */
function adminGroups(segment: Segment, menu: { core: string[]; extras: string[] }, choice: AdminMenu): NavGroup[] {
  const chosen = chosenGroups(choice);
  // Sem as Páginas some o caminho até elas: Configurações fica no fim do menu.
  if (!segment.internal) return choice.pages ? chosen : [...chosen, SETTINGS_GROUP];
  const shown = new Set([...menu.core, ...menu.extras].map((name) => MODULES[name]?.url));
  const rest = chosen.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.subItems !== undefined || !shown.has(item.url)),
  }));
  return [{ id: 5, label: "Atender", items: menu.extras.map(toNavItem) }, ...rest, SETTINGS_GROUP].filter(
    (group) => group.items.length > 0,
  );
}

export function AppSidebar({
  isAdmin,
  adminMenu,
  ...props
}: React.ComponentProps<typeof Sidebar> & { readonly isAdmin: boolean; readonly adminMenu: AdminMenu }) {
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
  const account = useAccount();
  const hidden = account?.hiddenModules;
  const products = account?.products;

  // Cliente vê só o que é do segmento e funciona; o administrador vê os módulos do segmento e o menu completo.
  const menu = isAdmin ? segmentMenu(segment, teamSize) : clientMenu(segment, teamSize, hidden, products);
  const segmentGroup: NavGroup = {
    id: 0,
    label: segmentLabel(segment),
    // O "Padrão" do menu completo já é o Início; sem os Painéis, ou no segmento do desenvolvedor, o Início fica no topo.
    items: (isAdmin && !segment.internal && adminMenu.panels ? menu.core.slice(1) : menu.core).map(toNavItem),
  };
  const groups: NavGroup[] = isAdmin
    ? [segmentGroup, ...adminGroups(segment, menu, adminMenu)]
    : [
        segmentGroup,
        { id: 1, label: "Também inclui", items: menu.extras.map(toNavItem) },
        SETTINGS_GROUP,
        // Um grupo com tudo desligado some, para não sobrar o título sozinho.
      ].filter((group) => group.items.length > 0);

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link prefetch={false} href="/dashboard/default">
                <AppLogo className="size-5! group-data-[collapsible=icon]:size-4!" />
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
        {/* O botão é para o cliente falar com o desenvolvedor: na conta dele, Feedback já está no menu. */}
        {!segment.internal && <FeedbackButton />}
        <NavUser user={me} isAdmin={isAdmin} />
      </SidebarFooter>
    </Sidebar>
  );
}
