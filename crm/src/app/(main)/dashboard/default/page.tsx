import type { Metadata } from "next";

import { requireAccount } from "@/server/session";

import { CompanyHome } from "./_components/company-home";

export const metadata: Metadata = {
  title: "Início",
  description: "O resumo da sua empresa: interessados, imóveis, visitas, contratos e tarefas.",
  alternates: {
    canonical: "/dashboard/default",
  },
};

export default async function Page() {
  return <CompanyHome account={await requireAccount()} />;
}
