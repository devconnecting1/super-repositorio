import type { Metadata } from "next";

import { PROFILE_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Perfil",
  description: "Seu nome e foto no SIGRA.",
  alternates: {
    canonical: PROFILE_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
