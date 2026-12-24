import Link from "next/link";

import { Globe } from "lucide-react";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { isSignedIn } from "@/server/session";
import { getInvite } from "@/server/team";
import { leaveForInvite } from "@/server/team-actions";

import { InviteForm } from "../../../_components/invite-form";

export const metadata: Metadata = {
  title: "Convite",
  description: "Crie o seu acesso ao SIGRA na equipe que convidou você.",
  // O endereço é de uma pessoa só: fica fora das buscas.
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [signedIn, invite] = await Promise.all([isSignedIn(), getInvite(token)]);
  const gone = invite.state === "invalid";

  let title = "Crie seu acesso";
  let description = "Você foi convidado para uma equipe no SIGRA.";
  if (invite.state === "valid") description = `Você foi convidado para a equipe ${invite.company}.`;
  if (signedIn) {
    title = "Você já está conectado";
    description = "Para criar o acesso deste convite, saia da conta aberta neste aparelho.";
  }
  if (gone) {
    title = "Este convite não vale mais";
    description = "Ele venceu ou já foi usado. Peça outro a quem convidou você.";
  }

  return (
    <>
      <div className="mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-medium text-balance">{title}</h1>
          <p className="text-muted-foreground text-sm text-pretty">{description}</p>
        </div>
        {!gone && signedIn && (
          <form action={leaveForInvite.bind(null, token)}>
            <Button type="submit" className="w-full">
              Sair e continuar
            </Button>
          </form>
        )}
        {!gone && !signedIn && <InviteForm token={token} name={invite.state === "valid" ? invite.name : ""} />}
        {gone && (
          <Button asChild variant="outline">
            <Link href={LOGIN_PATH} prefetch={false}>
              Ir para Entrar
            </Link>
          </Button>
        )}
      </div>

      <div className="absolute top-5 left-0 flex w-full justify-end px-10">
        <div className="text-muted-foreground text-sm">
          Já tem uma conta?{" "}
          <Link prefetch={false} className="text-foreground" href={LOGIN_PATH}>
            Entrar
          </Link>
        </div>
      </div>

      <div className="absolute bottom-5 left-0 flex w-full justify-between px-10">
        <div className="text-sm">{APP_CONFIG.copyright}</div>
        <div className="flex items-center gap-1 text-sm">
          <Globe className="text-muted-foreground size-4" />
          POR
        </div>
      </div>
    </>
  );
}
