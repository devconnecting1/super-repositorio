import { cookies } from "next/headers";
import Link from "next/link";

import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SEGMENTS } from "@/data/segments";
import { ADMIN_COOKIE, isAdminConfigured, isAdminToken } from "@/lib/admin";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { PRESENTATION_EXIT_PATH, PRESENTATION_PATH } from "@/lib/presentation";
import { getPresentation, isSignedIn } from "@/server/session";

export const metadata: Metadata = {
  title: "Administrador",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const configured = isAdminConfigured();
  const cookieStore = await cookies();
  const signedIn = isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
  const presenting = await getPresentation();
  const loggedIn = await isSignedIn();
  const hasAccount = signedIn && loggedIn;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight">Visão de administrador</h1>
          <p className="text-muted-foreground text-sm">
            {configured
              ? "Com o código, o painel mostra todos os módulos, até você sair ou trocar de conta."
              : "A visão de administrador ainda não foi configurada neste site."}
          </p>
          {configured && !loggedIn ? (
            <p className="text-sm">
              Para ver o painel ou apresentar,{" "}
              <Link href={LOGIN_PATH} prefetch={false} className="underline underline-offset-4">
                entre na sua conta
              </Link>{" "}
              e depois digite o código aqui.
            </p>
          ) : null}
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
          <section aria-labelledby="apresentar" className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex flex-col gap-1">
              <h2 id="apresentar" className="font-medium">
                Apresentar a um cliente
              </h2>
              <p className="text-muted-foreground text-sm">
                As telas mostram exemplos do ramo dele. Os seus dados ficam escondidos e nada é salvo.
              </p>
            </div>
            {hasAccount ? (
              <form action={PRESENTATION_PATH} method="post" className="flex flex-col gap-3">
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="ramo">Ramo do cliente</FieldLabel>
                  <NativeSelect id="ramo" name="ramo" defaultValue={presenting ?? "imobiliaria"} className="w-full">
                    {SEGMENTS.map((item) => (
                      <NativeSelectOption key={item.id} value={item.id}>
                        {item.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Button type="submit">Começar apresentação</Button>
              </form>
            ) : null}
            {presenting ? (
              <form action={PRESENTATION_EXIT_PATH} method="post">
                <Button type="submit" variant="outline" className="w-full">
                  Sair da apresentação
                </Button>
              </form>
            ) : null}
          </section>
        ) : null}

        {/* A lista de quem pagou é de clientes de verdade: não aparece com um cliente ao lado. */}
        {signedIn && !presenting ? (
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
