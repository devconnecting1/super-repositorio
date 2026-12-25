import type { Metadata } from "next";

import { COMPANY_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Empresa",
  description: "O nome, o segmento e o tamanho da equipe da sua empresa no SIGRA.",
  alternates: {
    canonical: COMPANY_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
