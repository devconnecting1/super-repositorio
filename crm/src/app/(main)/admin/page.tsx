import { cookies } from "next/headers";
import Link from "next/link";

import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ADMIN_COOKIE, isAdminConfigured, isAdminToken } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Administrador",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const configured = isAdminConfigured();
  const cookieStore = await cookies();
  const signedIn = isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight">Visão de administrador</h1>
          <p className="text-muted-foreground text-sm">
            {configured
              ? "Com o código, o painel mostra todos os módulos."
              : "A visão de administrador ainda não foi configurada neste site."}
          </p>
        </div>

        {configured ? (
          <form action="/admin/entrar" method="post" className="flex flex-col gap-4">
            <FieldGroup className="gap-3">
              <Field className="gap-1.5" data-invalid={Boolean(erro)}>
                <FieldLabel htmlFor="codigo">Código</FieldLabel>
                <Input id="codigo" name="codigo" type="password" autoComplete="current-password" required />
                {erro ? (
                  <FieldError>
                    {erro === "espera" ? "Muitas tentativas. Espere 15 minutos." : "Código incorreto."}
                  </FieldError>
                ) : null}
              </Field>
            </FieldGroup>
            <Button type="submit">Entrar</Button>
          </form>
        ) : null}

        {signedIn ? (
          <Link href="/admin/assinaturas" prefetch={false} className="text-sm underline underline-offset-4">
            Ver quem pagou e quem deve
          </Link>
        ) : null}

        <Link href="/dashboard/default" prefetch={false} className="text-sm underline underline-offset-4">
          Voltar ao painel
        </Link>
      </div>
    </main>
  );
}
