"use client";

import { useState } from "react";

import Link from "next/link";

import {
  CreditCard,
  Download,
  EllipsisVertical,
  LogIn,
  LogOut,
  MessageSquareDot,
  Presentation,
  Settings,
  ShieldOff,
  UserPlus,
} from "lucide-react";

import { InstallHelp, useInstallApp } from "@/components/install-app";
import { SignOutDialog } from "@/components/sign-out-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useAccount } from "@/lib/account-context.client";
import { ADMIN_PATH } from "@/lib/admin-menu";
import { BILLING_PATH } from "@/lib/billing";
import { leaveAdminView } from "@/lib/leave-admin-view.client";
import { PROFILE_PATH } from "@/lib/settings";
import { getInitials } from "@/lib/utils";

export function NavUser({
  user,
  isAdmin,
}: {
  readonly user: {
    readonly name: string;
    readonly email: string;
    readonly avatar: string;
  };
  readonly isAdmin: boolean;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const account = useAccount();
  const app = useInstallApp();
  const [leaving, setLeaving] = useState(false);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage src={user.avatar || undefined} alt={user.name} className="rounded-lg" />
                <AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="text-muted-foreground truncate text-xs">{user.email}</span>
              </div>
              <EllipsisVertical className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={user.avatar || undefined} alt={user.name} className="rounded-lg" />
                  <AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="text-muted-foreground truncate text-xs">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href={PROFILE_PATH} prefetch={false} onClick={() => setOpenMobile(false)}>
                  <Settings />
                  Configurações
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={BILLING_PATH} prefetch={false} onClick={() => setOpenMobile(false)}>
                  <CreditCard />
                  Assinatura
                </Link>
              </DropdownMenuItem>
              {app.canInstall && (
                <DropdownMenuItem onSelect={app.install}>
                  <Download />
                  Instalar o app
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <DropdownMenuItem>
                  <MessageSquareDot />
                  Notificações
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {isAdmin ? (
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link href={ADMIN_PATH} prefetch={false}>
                    <Presentation />
                    Apresentar a um cliente
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={leaveAdminView}>
                  <ShieldOff />
                  Sair da visão de administrador
                </DropdownMenuItem>
              </DropdownMenuGroup>
            ) : null}
            {account ? (
              <DropdownMenuItem onSelect={() => setLeaving(true)}>
                <LogOut />
                Sair
              </DropdownMenuItem>
            ) : (
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link href="/auth/v2/login" prefetch={false}>
                    <LogIn />
                    Entrar
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/auth/v2/register" prefetch={false}>
                    <UserPlus />
                    Criar conta
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <InstallHelp open={app.helpOpen} onOpenChange={app.setHelpOpen} />
        <SignOutDialog open={leaving} onOpenChange={setLeaving} />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
