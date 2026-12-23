import type { Metadata } from "next";

import { Register } from "./_components/register";

export const metadata: Metadata = {
  title: "Painel de ponto de venda com shadcn/ui",
  description: "Navegue pelos produtos, segure pedidos e teste o caixa com cartão, dinheiro e pagamento dividido.",
  alternates: { canonical: "/dashboard/pos" },
};

export default function Page() {
  return (
    <div
      data-content-padding="false"
      className="@container h-[calc(100dvh-var(--dashboard-header-height))] p-4 tabular-nums md:p-6"
    >
      <div className="flex h-full flex-col gap-3">
        <Register />
      </div>
    </div>
  );
}
