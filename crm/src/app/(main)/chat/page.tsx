import type { Metadata } from "next";

import { Chat } from "./_components/chat";
import { conversations } from "./_components/data";

export const metadata: Metadata = {
  title: "Chat de atendimento com shadcn/ui",
  description: "Conheça um chat com busca de conversas, mensagens, notas internas e dados do contato.",
  alternates: {
    canonical: "/chat",
  },
};

export default function Page() {
  return <Chat conversations={conversations} />;
}
