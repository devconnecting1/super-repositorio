"use client";

import { useState, type ComponentProps, type ComponentType, type MouseEvent } from "react";
import {
  Activity,
  Bell,
  Box,
  Braces,
  ChartLine,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Cpu,
  Database,
  Flag,
  Globe,
  Grid2x2,
  Layers,
  MoreHorizontal,
  Plug,
  Search,
  Shield,
  Terminal,
  Workflow,
  Zap,
  type IconProps,
} from "@keyline-icons/react";
import { cn } from "cn";

import { Avatar, AvatarFallback } from "@blocos/blocks-ui/components/avatar";
import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@blocos/blocks-ui/components/dropdown-menu";
import { Empty, EmptyDescription } from "@blocos/blocks-ui/components/empty";
import { TooltipProvider } from "@blocos/blocks-ui/components/tooltip";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@blocos/blocks-ui/components/sidebar";

type NavigationItem = {
  title: string;
  href: string;
  icon: ComponentType<IconProps>;
  disabled?: boolean;
  chevron?: boolean;
};

const groups: NavigationItem[][] = [
  [
    { title: "Projetos", href: "/workspace/projects", icon: Grid2x2 },
    { title: "Implantações", href: "/workspace/deployments", icon: Box },
    { title: "Builds", href: "/workspace/builds", icon: Zap },
    { title: "Logs", href: "/workspace/logs", icon: Terminal, chevron: true },
    { title: "Análises", href: "/workspace/analytics", icon: ChartLine },
    { title: "Monitoramento", href: "/workspace/monitoring", icon: Activity, chevron: true },
    { title: "Segurança", href: "/workspace/security", icon: Shield, chevron: true },
  ],
  [
    { title: "Variáveis de ambiente", href: "/workspace/environment", icon: Braces },
    { title: "Domínios", href: "/workspace/domains", icon: Globe },
    { title: "Integrações", href: "/workspace/integrations", icon: Plug },
    { title: "Armazenamento", href: "/workspace/storage", icon: Database },
    { title: "Feature flags", href: "/workspace/flags", icon: Flag },
    { title: "Gateway de IA", href: "/workspace/ai", icon: Cpu, chevron: true },
    { title: "Sandboxes", href: "/workspace/sandboxes", icon: Layers },
    { title: "Fluxos de trabalho", href: "/workspace/workflows", icon: Workflow, disabled: true },
  ],
];

const workspaces = ["Estúdio Ipê", "Espaço pessoal"];

export type DeveloperSidebarProps = ComponentProps<typeof Sidebar> & {
  activePath?: string;
  onNavigate?: (href: string) => void;
};

// Ignora acentos e maiúsculas na busca.
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// Renderize dentro de um SidebarProvider para compartilhar a navegação no celular com o seu layout.
export function DeveloperSidebar({
  activePath = "/workspace/projects",
  onNavigate,
  className,
  collapsible = "icon",
  ...props
}: DeveloperSidebarProps) {
  const { setOpenMobile, state, isMobile } = useSidebar();
  const [workspace, setWorkspace] = useState(workspaces[0]);
  const [query, setQuery] = useState("");
  const isIconCollapsed = state === "collapsed" && !isMobile && collapsible === "icon";
  const search = isIconCollapsed ? "" : normalize(query.trim());
  const visibleGroups = groups.map((items) => items.filter((item) => normalize(item.title).includes(search)));

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (onNavigate && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      onNavigate(href);
    }
    setOpenMobile(false);
  }

  function renderItem(item: NavigationItem) {
    const Icon = item.icon;
    const active = activePath === item.href || activePath.startsWith(`${item.href}/`);

    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton
          className="gap-2 font-normal data-active:font-normal"
          isActive={active}
          tooltip={item.disabled ? undefined : item.title}
          disabled={item.disabled}
          render={
            item.disabled ? undefined : (
              <a
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => navigate(event, item.href)}
              />
            )
          }
        >
          <Icon aria-hidden="true" />
          <span className="flex-1">{item.title}</span>
          {item.chevron && <ChevronRight aria-hidden="true" className="ml-auto group-data-[collapsible=icon]:hidden" />}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <TooltipProvider>
      <Sidebar collapsible={collapsible} className={cn("h-full", className)} {...props}>
        <SidebarHeader>
          <div className="flex items-center gap-0">
            <SidebarMenu className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<SidebarMenuButton className="gap-1 px-1" />}>
                    <Avatar size="sm" className="rounded-sm after:rounded-sm">
                      <AvatarFallback className="rounded-sm">{workspace === workspaces[0] ? "I" : "E"}</AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1 truncate font-medium">{workspace}</span>
                    <Badge variant="secondary">Pro</Badge>
                    <ChevronsUpDown aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Espaços de trabalho</DropdownMenuLabel>
                      {workspaces.map((name) => (
                        <DropdownMenuItem key={name} onClick={() => setWorkspace(name)}>
                          {name}
                          {workspace === name && <Check aria-hidden="true" className="ml-auto" />}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            </SidebarMenu>
            <SidebarTrigger className="shrink-0" />
          </div>
          <div className="relative group-data-[collapsible=icon]:hidden">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <SidebarInput
              aria-label="Buscar itens do menu"
              placeholder="Buscar"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setQuery("");
                  event.currentTarget.blur();
                }
              }}
              className="pl-8"
            />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <nav aria-label="Navegação do espaço de trabalho">
            {visibleGroups.map(
              (items, index) =>
                items.length > 0 && (
                  <SidebarGroup key={index} className="py-1 first:pt-0">
                    {index > 0 && <SidebarSeparator className="mx-0 my-2" />}
                    <SidebarGroupContent>
                      <SidebarMenu className="gap-px">{items.map(renderItem)}</SidebarMenu>
                    </SidebarGroupContent>
                  </SidebarGroup>
                ),
            )}
            {visibleGroups.every((items) => items.length === 0) && (
              <Empty role="status" className="px-2 py-6">
                <EmptyDescription>Nenhum item encontrado.</EmptyDescription>
              </Empty>
            )}
          </nav>
        </SidebarContent>
        <SidebarFooter className="flex-row items-center gap-1 px-3 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:px-2">
          <SidebarMenu className="min-w-0 flex-1 group-data-[collapsible=icon]:flex-none">
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<SidebarMenuButton className="gap-1 px-0 font-normal group-data-[collapsible=icon]:p-1!" />}
                  aria-label="Menu da conta"
                >
                  <Avatar size="sm" className="rounded-sm after:rounded-sm">
                    <AvatarFallback className="rounded-sm">M</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden">Marina Duarte</span>
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full border group-data-[collapsible=icon]:hidden"
                  >
                    <MoreHorizontal />
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" className="min-w-44">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Marina Duarte</DropdownMenuLabel>
                    <DropdownMenuItem
                      render={
                        <a href="/workspace/account" onClick={(event) => navigate(event, "/workspace/account")} />
                      }
                    >
                      Configurações da conta
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      render={
                        <a href="/workspace/billing" onClick={(event) => navigate(event, "/workspace/billing")} />
                      }
                    >
                      Cobrança
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      render={
                        <a href="/workspace/support" onClick={(event) => navigate(event, "/workspace/support")} />
                      }
                    >
                      Ajuda e suporte
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="outline" size="icon-sm" className="relative rounded-full" />}
              aria-label="Notificações, uma não lida"
            >
              <Bell />
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-primary ring-2 ring-sidebar"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" className="min-w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Notificações</DropdownMenuLabel>
                <DropdownMenuItem
                  render={
                    <a href="/workspace/deployments" onClick={(event) => navigate(event, "/workspace/deployments")} />
                  }
                >
                  Sua última implantação está pronta
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
    </TooltipProvider>
  );
}
