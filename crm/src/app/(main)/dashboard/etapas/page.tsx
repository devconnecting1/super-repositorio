import type { Metadata } from "next";

import { PIPELINE_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Etapas e origens",
  description: "Escolha as etapas do funil e de onde as pessoas chegam.",
  alternates: {
    canonical: PIPELINE_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
