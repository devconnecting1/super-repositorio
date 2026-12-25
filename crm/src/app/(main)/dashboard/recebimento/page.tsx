import type { Metadata } from "next";

import { RECEIVING_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Pix, boleto e nota",
  description: "Ligue a conta do Asaas da empresa e preencha os dados da nota fiscal de serviço.",
  alternates: {
    canonical: RECEIVING_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
