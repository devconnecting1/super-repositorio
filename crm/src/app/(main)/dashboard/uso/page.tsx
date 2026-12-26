import type { Metadata } from "next";

import { USAGE_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Uso do plano",
  description: "Quanto do seu plano do SIGRA já está em uso.",
  alternates: {
    canonical: USAGE_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
