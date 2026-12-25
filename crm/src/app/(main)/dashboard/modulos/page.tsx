import type { Metadata } from "next";

import { MODULES_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Módulos",
  description: "Ligue e desligue os itens do menu do SIGRA para a sua empresa.",
  alternates: {
    canonical: MODULES_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
