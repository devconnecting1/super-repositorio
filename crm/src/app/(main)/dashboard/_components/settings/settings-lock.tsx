import Link from "next/link";

import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ADMIN_PATH } from "@/lib/admin-menu";

/** O que a conta do desenvolvedor vê em cada seção de Configurações antes de digitar o código. */
export function SettingsLock() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Lock aria-hidden />
        </EmptyMedia>
        <EmptyTitle>Confirme que é você</EmptyTitle>
        <EmptyDescription>
          Digite o código do administrador para abrir as Configurações neste navegador.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link href={ADMIN_PATH} prefetch={false}>
            Digitar o código
          </Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
