import type { Metadata } from "next";

import { RECEIVING_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Recebimento por PIX",
  description: "Cadastre a chave PIX da empresa para cobrar os clientes com QR e copia e cola.",
  alternates: {
    canonical: RECEIVING_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
