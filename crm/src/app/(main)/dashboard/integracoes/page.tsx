import type { Metadata } from "next";

import { INTEGRATIONS_PATH } from "@/lib/google";

export const metadata: Metadata = {
  title: "Integrações",
  description: "Ligue a Google Agenda e o Gmail à sua conta do SIGRA e veja os acessos permitidos.",
  alternates: {
    canonical: INTEGRATIONS_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
