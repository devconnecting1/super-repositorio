import { cookies } from "next/headers";
import Link from "next/link";

import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PUBLIC_SEGMENTS } from "@/data/segments";
import { ADMIN_COOKIE, githubLogin, isAdminToken, isCodeConfigured } from "@/lib/admin";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { PRESENTATION_EXIT_PATH, PRESENTATION_PATH } from "@/lib/presentation";
import { getPresentation, isSignedIn } from "@/server/session";

export const metadata: Metadata = {
  title: "Administrador",
  robots: { index: false, follow: false },
};

function errorMessages(erro: string | undefined) {
  return {
    github:
      (erro === "github" && "O login com o GitHub não foi concluído. Tente de novo.") ||
      (erro === "conta" && "Essa conta do GitHub não tem acesso."),
    code: (erro === "1" && "Código incorreto.") || (erro === "espera" && "Muitas tentativas. Espere 15 minutos."),
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const withGithub = githubLogin() !== null;
  const withCode = isCodeConfigured();
  const cookieStore = await cookies();
  const signedIn = isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
  const presenting = await getPresentation();
  const loggedIn = await isSignedIn();
  const hasAccount = signedIn && loggedIn;
  const errors = errorMessages(erro);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight">Visão de administrador</h1>
          <p className="text-muted-foreground text-sm">
            {withGithub || withCode
              ? "Depois de entrar, o painel mostra todos os módulos, até você sair ou trocar de conta."
              : "A visão de administrador ainda não foi configurada neste site."}
          </p>
          {signedIn ? (
            <p className="text-muted-foreground text-sm">
              Se você apagar a sua conta e criar de novo com o mesmo e-mail neste navegador, a visão volta sozinha.
            </p>
          ) : null}
          {(withGithub || withCode) && !loggedIn ? (
            <p className="text-sm">
              Para ver o painel ou apresentar,{" "}
              <Link href={LOGIN_PATH} prefetch={false} className="underline underline-offset-4">
                entre na sua conta
              </Link>{" "}
              e depois volte aqui.
            </p>
          ) : null}
        </div>

        {/* O botão do GitHub só existe nesta página: nenhuma tela do cliente leva a ele. */}
        {withGithub && !signedIn ? (
          <form action="/admin/github" method="post" className="flex flex-col gap-2">
            <Button type="submit">Entrar com o GitHub</Button>
            {errors.github ? <FieldError>{errors.github}</FieldError> : null}
          </form>
        ) : null}

        {withCode ? (
          <form action="/admin/entrar" method="post" className="flex flex-col gap-4">
            <FieldGroup className="gap-3">
              <Field className="gap-1.5" data-invalid={Boolean(errors.code)}>
                <FieldLabel htmlFor="codigo">Código</FieldLabel>
                <Input id="codigo" name="codigo" type="password" autoComplete="current-password" required />
                {errors.code ? <FieldError>{errors.code}</FieldError> : null}
              </Field>
            </FieldGroup>
            <Button type="submit" variant={withGithub ? "outline" : "default"}>
              {withGithub ? "Entrar com o código" : "Entrar"}
            </Button>
          </form>
        ) : null}

        {signedIn ? (
          <section aria-labelledby="apresentar" className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex flex-col gap-1">
              <h2 id="apresentar" className="font-medium">
                Apresentar a um cliente
              </h2>
              <p className="text-muted-foreground text-sm">
                As telas mostram exemplos do segmento dele. Os seus dados ficam escondidos e nada é salvo.
              </p>
            </div>
            {hasAccount ? (
              <form action={PRESENTATION_PATH} method="post" className="flex flex-col gap-3">
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="segmento">Segmento do cliente</FieldLabel>
                  <NativeSelect
                    id="segmento"
                    name="segmento"
                    defaultValue={presenting ?? "imobiliaria"}
                    className="w-full"
                  >
                    {PUBLIC_SEGMENTS.map((item) => (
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

        {signedIn && !presenting ? (
          <Link href="/admin/feedback" prefetch={false} className="text-sm underline underline-offset-4">
            Ler o feedback dos clientes
          </Link>
        ) : null}

        {signedIn && !presenting ? (
          <Link href="/admin/erros" prefetch={false} className="text-sm underline underline-offset-4">
            Ver os erros do sistema
          </Link>
        ) : null}

        {signedIn && !presenting ? (
          <Link href="/admin/lucro" prefetch={false} className="text-sm underline underline-offset-4">
            Ver o lucro
          </Link>
        ) : null}

        <Link href="/dashboard/default" prefetch={false} className="text-sm underline underline-offset-4">
          Voltar ao painel
        </Link>
      </div>
    </main>
  );
}
