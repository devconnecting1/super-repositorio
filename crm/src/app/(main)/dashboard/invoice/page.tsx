import { Save, Send } from "lucide-react";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

import { Invoice } from "./_components/invoice";

export const metadata: Metadata = {
  title: "Painel de faturas com shadcn/ui",
  description: "Conheça um painel para criar, revisar, salvar e enviar faturas a clientes.",
  alternates: {
    canonical: "/dashboard/invoice",
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl leading-none font-medium tracking-tight">Nova fatura</h1>
          <p className="text-muted-foreground text-sm">Preencha os dados, revise a prévia e envie ao cliente.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline">
            <Save data-icon="inline-start" />
            Salvar rascunho
          </Button>
          <Button type="button">
            <Send data-icon="inline-start" />
            Enviar fatura
          </Button>
        </div>
      </div>

      <Invoice />
    </div>
  );
}
