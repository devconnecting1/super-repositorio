import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { ADMIN_PATH } from "@/lib/admin-menu";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { isSignedIn } from "@/server/session";

import { AdminAccess, isAdminConfigured } from "./_components/admin-access";

export const metadata: Metadata = {
  title: "Administrador",
  robots: { index: false, follow: false },
};

/** Só para quem ainda não entrou na conta. Com conta aberta, a tela fica dentro do painel, com o menu. */
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  if (await isSignedIn()) redirect(erro ? `${ADMIN_PATH}?erro=${encodeURIComponent(erro)}` : ADMIN_PATH);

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
              ? "Depois de entrar, o painel abre as telas do administrador, até você sair ou trocar de conta."
              : "A visão de administrador ainda não foi configurada neste site."}
          </p>
          {configured ? (
            <p className="text-sm">
              Para ver o painel ou apresentar,{" "}
              <Link href={LOGIN_PATH} prefetch={false} className="underline underline-offset-4">
                entre na sua conta
              </Link>{" "}
              e depois volte aqui.
            </p>
          ) : null}
        </div>

        <AdminAccess erro={erro} signedIn={signedIn} />
      </div>
    </main>
  );
}
