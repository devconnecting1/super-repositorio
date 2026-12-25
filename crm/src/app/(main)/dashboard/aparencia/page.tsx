import type { Metadata } from "next";

import { APPEARANCE_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Aparência",
  description: "Tema, fonte e disposição do painel do SIGRA.",
  alternates: {
    canonical: APPEARANCE_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
