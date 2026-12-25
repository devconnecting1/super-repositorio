import type { Metadata } from "next";

import { MESSAGES_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Mensagens",
  description: "Escreva as mensagens prontas de WhatsApp da sua empresa.",
  alternates: {
    canonical: MESSAGES_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
