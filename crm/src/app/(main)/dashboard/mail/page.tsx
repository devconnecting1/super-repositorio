import type { Metadata } from "next";

import { formatWhen } from "@/lib/brazil-date";
import { isGoogleReady } from "@/server/google/config";
import { listConnections } from "@/server/google/connections";
import { listSentEmails } from "@/server/google/sent";
import { getSession, requireAccount } from "@/server/session";

import { MailPreview } from "./_components/mail-preview";
import { Outbox } from "./_components/outbox";

export const metadata: Metadata = {
  title: "E-mail",
  robots: {
    index: false,
    follow: true,
  },
};

/** Exemplos para o modo apresentação. */
const SAMPLES = [
  {
    id: "exemplo-1",
    to: "marina.duarte@cliente.example",
    subject: "Orçamento da revisão",
    body: "Olá, Marina! Segue o orçamento combinado. Qualquer dúvida, é só responder este e-mail.",
    when: "qua, 23/12 às 15:20",
  },
];

export default async function Page() {
  // Sem as chaves do Google, a tela continua sendo só a demonstração.
  if (!isGoogleReady()) return <MailPreview />;

  const account = await requireAccount();
  const session = await getSession();
  if (!session) {
    return <Outbox demo={account.presentation} connection={{ email: account.email, broken: false }} sent={SAMPLES} />;
  }

  const [connections, sent] = await Promise.all([listConnections(session), listSentEmails(session)]);
  const gmail = connections.find((item) => item.service === "gmail");

  return (
    <Outbox
      connection={gmail && { email: gmail.email, broken: gmail.broken }}
      sent={sent.map((item) => ({ ...item, when: formatWhen(item.sentAt) }))}
    />
  );
}
