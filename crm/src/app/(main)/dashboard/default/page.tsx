import type { Metadata } from "next";

import { getDeveloperAccess } from "@/server/developer";
import { requireAccount } from "@/server/session";

import { DeveloperOverview } from "../dev/_components/overview";
import { CompanyHome } from "./_components/company-home";

export const metadata: Metadata = {
  title: "Início",
  description: "O resumo da sua empresa: interessados, imóveis, visitas, contratos e tarefas.",
  alternates: {
    canonical: "/dashboard/default",
  },
};

export default async function Page() {
  const account = await requireAccount();
  // Na conta do desenvolvedor, o Início é o SIGRA inteiro.
  if (await getDeveloperAccess()) return <DeveloperOverview />;
  return <CompanyHome account={account} />;
}
