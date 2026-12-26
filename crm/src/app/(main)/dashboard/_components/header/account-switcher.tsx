"use client";

import { useState } from "react";

import Link from "next/link";

import { cn } from "cn";
import { Bell, Check, CreditCard, Download, LogIn, LogOut, Settings } from "lucide-react";

import { InstallHelp, useInstallApp } from "@/components/install-app";
import { SignOutDialog } from "@/components/sign-out-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { rootUser } from "@/data/users";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { BILLING_PATH } from "@/lib/billing";
import { useMe } from "@/lib/profile-choice.client";
import { PROFILE_PATH } from "@/lib/settings";
import { getInitials } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = { administrator: "Administrador", admin: "Admin", owner: "Dono da conta" };

export function AccountSwitcher({
  users,
}: {
  readonly users: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly avatar: string;
    readonly role: string;
  }>;
}) {
  const me = useMe();
  const account = useAccount();
  const adminView = useAdminView();
  const app = useInstallApp();
  const [leaving, setLeaving] = useState(false);
  const [activeId, setActiveId] = useState(users[0]?.id);
  // Com conta aparece só ela; sem conta, o usuário de exemplo leva o nome e a foto de quem está usando.
  const people = account
    ? [{ id: account.userId, name: me.name, email: me.email, avatar: me.avatar, role: "owner" }]
    : users.map((user) =>
        user.id === rootUser.id ? { ...user, name: me.name, email: me.email, avatar: me.avatar } : user,
      );
  const activeUser = people.find((user) => user.id === activeId) ?? people[0];

  if (!activeUser) {
    return null;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Conta de ${activeUser.name}`}
            className="focus-visible:outline-ring cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarImage src={activeUser.avatar || undefined} alt="" className="rounded-lg" />
              <AvatarFallback>{getInitials(activeUser.name)}</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-56 space-y-1 rounded-lg" side="bottom" align="end" sideOffset={4}>
          {people.map((user) => (
            <DropdownMenuItem
              key={user.id}
              className={cn("p-0", user.id === activeUser.id && "bg-accent/50")}
              aria-current={user.id === activeUser.id ? "true" : undefined}
              onClick={() => setActiveId(user.id)}
            >
              <div className="flex w-full items-center gap-2 px-1 py-1.5">
                <Avatar className="size-9 rounded-lg">
                  <AvatarImage src={user.avatar || undefined} alt={user.name} className="rounded-lg" />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
                <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{user.name}</span>
                  <span className="truncate text-xs">{ROLE_LABELS[user.role] ?? user.role}</span>
                </div>
                <span
                  className={cn(
                    "text-primary mr-1 flex size-5 items-center justify-center rounded-full opacity-0",
                    user.id === activeUser.id && "opacity-100",
                  )}
                >
                  <Check aria-hidden="true" />
                </span>
              </div>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link href={PROFILE_PATH} prefetch={false}>
                <Settings />
                Configurações
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={BILLING_PATH} prefetch={false}>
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
            {adminView && (
              <DropdownMenuItem>
                <Bell />
                Notificações
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          {account ? (
            <DropdownMenuItem onSelect={() => setLeaving(true)}>
              <LogOut />
              Sair
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem asChild>
              <Link href="/auth/v2/login" prefetch={false}>
                <LogIn />
                Entrar
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <InstallHelp open={app.helpOpen} onOpenChange={app.setHelpOpen} />
      <SignOutDialog open={leaving} onOpenChange={setLeaving} />
    </>
  );
}
