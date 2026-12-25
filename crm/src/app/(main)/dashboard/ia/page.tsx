import type { Metadata } from "next";

import { AI_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Assistentes de IA",
  description: "Ligue o Claude ou o ChatGPT ao SIGRA e escolha o que eles podem fazer.",
  alternates: {
    canonical: AI_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
