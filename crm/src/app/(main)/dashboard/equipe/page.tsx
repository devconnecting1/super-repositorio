import type { Metadata } from "next";

import { TEAM_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Equipe",
  description: "Quem usa o SIGRA na sua empresa: convites e acessos.",
  alternates: {
    canonical: TEAM_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
