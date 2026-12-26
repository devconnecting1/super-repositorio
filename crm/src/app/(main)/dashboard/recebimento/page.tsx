import type { Metadata } from "next";

import { RECEIVING_PATH } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Boleto e cartão",
  description: "Ligue a conta da Stripe da empresa para receber por boleto e cartão.",
  alternates: {
    canonical: RECEIVING_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
