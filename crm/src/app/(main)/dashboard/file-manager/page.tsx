import type { Metadata } from "next";

import { companyData } from "@/server/company-data";
import { getPresentation } from "@/server/session";

import { CompanyFiles } from "./_components/company-files";

export const metadata: Metadata = {
  title: "Arquivos",
  description: "Os arquivos da sua empresa: enviar, baixar e excluir.",
  alternates: {
    canonical: "/dashboard/file-manager",
  },
};

export default async function Page() {
  const data = await companyData();
  const demo = (await getPresentation()) !== null;
  return <CompanyFiles files={(await data.listFiles()) ?? []} demo={demo} />;
}
