import type { Metadata } from "next";

import { SECURITY_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Segurança",
  description: "Troque a senha, veja os aparelhos conectados ou exclua a sua conta do SIGRA.",
  alternates: {
    canonical: SECURITY_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
