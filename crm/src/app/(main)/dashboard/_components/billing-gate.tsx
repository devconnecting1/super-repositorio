"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isAdminScreen } from "@/lib/admin-menu";
import { accessFor, BILLING_PATH, READ_ONLY_AFTER_DAYS, type Trial } from "@/lib/billing";
import { SECURITY_PATH } from "@/lib/settings";
import { useScreenPath } from "@/lib/use-screen-path.client";

/** Avisa do atraso da mensalidade e, depois do prazo, deixa só pagamento e segurança. Avisa do teste que terminou. */
export function BillingGate({
  overdueDays,
  trial,
  inDialog = false,
  children,
}: {
  /** Só o atraso de fatura; o teste terminado vem em `trial`. */
  overdueDays: number;
  trial: Trial | null;
  /** Dentro da janela de Configurações vale a seção aberta, e o link para pagar troca de seção. */
  inDialog?: boolean;
  children: ReactNode;
}) {
  const current = usePathname();
  const screen = useScreenPath();
  // A tela atrás da janela continua valendo pelo endereço dela, não pelo da janela.
  const pathname = inDialog ? current : screen;
  const access = accessFor(overdueDays);
  // Pagar, trocar a senha e excluir a conta continuam possíveis com qualquer atraso.
  if (pathname === BILLING_PATH || pathname === SECURITY_PATH) return children;
  // As telas do administrador não são da empresa: a mensalidade dela não as fecha.
  if (isAdminScreen(pathname)) return children;
  if (access === "em-dia") {
    if (!trial || trial.daysLeft >= 0) return children;
    return (
      <>
        <Alert className="mb-4">
          <TriangleAlert aria-hidden />
          <AlertTitle>Seu teste grátis terminou</AlertTitle>
          <AlertDescription>
            Você pode ver tudo, mas não criar nem mudar. Nada foi apagado.{" "}
            <Link href={BILLING_PATH} prefetch={false} replace={inDialog}>
              Ver planos e assinar
            </Link>
          </AlertDescription>
        </Alert>
        {children}
      </>
    );
  }

  const days = overdueDays === 1 ? "1 dia" : `${overdueDays} dias`;

  if (access === "bloqueada") {
    return (
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <CardTitle>Acesso pausado</CardTitle>
          <CardDescription>
            A mensalidade está atrasada há {days}. Os seus dados estão guardados e voltam quando o pagamento chegar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href={BILLING_PATH} prefetch={false} replace={inDialog}>
              Ver e pagar
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Alert className="mb-4">
        <TriangleAlert aria-hidden />
        <AlertTitle>Mensalidade atrasada há {days}</AlertTitle>
        <AlertDescription>
          {access === "so-leitura"
            ? "Você pode ver tudo, mas não criar nem mudar até pagar."
            : `Com ${READ_ONLY_AFTER_DAYS} dias de atraso, o painel fica só para leitura.`}{" "}
          <Link href={BILLING_PATH} prefetch={false} replace={inDialog}>
            Ver e pagar
          </Link>
        </AlertDescription>
      </Alert>
      {children}
    </>
  );
}
