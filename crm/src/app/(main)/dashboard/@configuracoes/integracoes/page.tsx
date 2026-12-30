import Link from "next/link";

import { isGoogleReady } from "@/server/google/config";
import { listConnections } from "@/server/google/connections";
import { getSession, requireAccount } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsPanel } from "../../_components/settings/settings-form";
import { SettingsLock } from "../../_components/settings/settings-lock";
import { GoogleCard } from "../../integracoes/_components/google-card";

/** O que dizer na volta da tela do Google. */
const RESULTS: Record<string, string> = {
  agenda: "Google Agenda conectada. Os próximos compromissos já estão indo para lá.",
  gmail: "Gmail conectado. Já dá para enviar e-mails pelo SIGRA.",
  negado: "Você não permitiu o acesso, então nada foi conectado.",
  "sem-permissao": "Faltou marcar a permissão na tela do Google. Conecte de novo e deixe a caixa marcada.",
  expirou: "O pedido passou do tempo ou foi aberto em outra aba. Tente conectar de novo.",
  indisponivel: "A conexão com o Google ainda não está disponível neste SIGRA.",
  apresentacao: "Na apresentação nada é conectado.",
  erro: "Não consegui conectar. Tente de novo.",
};

const connectedOn = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(value));

export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string | string[] }> }) {
  if (await isSettingsLocked()) return <SettingsLock />;

  const account = await requireAccount();
  const { google } = await searchParams;
  const result = typeof google === "string" && Object.hasOwn(RESULTS, google) ? RESULTS[google] : undefined;
  const ready = isGoogleReady();
  // Na apresentação não há sessão: os cartões aparecem como para quem ainda não conectou.
  const session = await getSession();
  const connections = session && ready ? await listConnections(session) : [];

  return (
    <>
      {result && (
        <p role="status" className="bg-muted/50 my-5 rounded-lg border p-3 text-sm">
          {result}
        </p>
      )}

      <SettingsPanel>
        {(["agenda", "gmail"] as const).map((service) => {
          const connection = connections.find((item) => item.service === service);
          return (
            <GoogleCard
              key={service}
              service={service}
              available={ready}
              presentation={account.presentation === true}
              connection={
                connection && {
                  email: connection.email,
                  since: connectedOn(connection.connectedAt),
                  broken: connection.broken,
                }
              }
            />
          );
        })}
      </SettingsPanel>

      <p className="text-muted-foreground py-4 text-sm">
        Você também pode tirar o acesso nas permissões da sua Conta Google. Como os dados são usados está na{" "}
        <Link href="/privacidade" prefetch={false} className="underline underline-offset-4">
          Política de Privacidade
        </Link>
        .
      </p>
    </>
  );
}
