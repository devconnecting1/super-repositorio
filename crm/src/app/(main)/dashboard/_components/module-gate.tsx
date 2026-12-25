"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

import { EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ALWAYS_ON } from "@/lib/access";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { MODULES_PATH } from "@/lib/settings";

/** Tela que o dono desligou em Configurações > Módulos não abre, nem pelo endereço. */
export function ModuleGate({ children }: { children: ReactNode }) {
  // A tela por baixo, e não o endereço: com Configurações aberta em janela ela continua a mesma.
  const segment = useSelectedLayoutSegment();
  const account = useAccount();
  const adminView = useAdminView();
  const url = `/dashboard/${segment}`;
  if (adminView || ALWAYS_ON.has(url) || !account?.hiddenModules?.includes(url)) return children;

  const owner = account.role === "owner";
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <EyeOff aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Este módulo está desligado</EmptyTitle>
        <EmptyDescription>
          {owner ? "Você liga de novo em Configurações, na parte Módulos." : "Quem liga de novo é o dono da conta."}{" "}
          Nada foi apagado.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center">
        {owner && (
          <Button asChild>
            <Link href={MODULES_PATH} prefetch={false}>
              Abrir Módulos
            </Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/dashboard/default" prefetch={false}>
            Ir para o início
          </Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
