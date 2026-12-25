import type { Metadata } from "next";

import { BILLING_PATH } from "@/lib/billing";

export const metadata: Metadata = {
  title: "Assinatura",
  description: "A mensalidade do SIGRA por Pix, boleto, crédito ou débito.",
  alternates: {
    canonical: BILLING_PATH,
  },
};

/** A tela é a janela de Configurações (@configuracoes). Aqui fica só o título da aba e o fundo. */
export default function Page() {
  return null;
}
