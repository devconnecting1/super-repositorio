import type { Metadata } from "next";

import { listFiles } from "@/server/data";

import { CompanyFiles } from "./_components/company-files";

export const metadata: Metadata = {
  title: "Arquivos",
  description: "Os arquivos da sua empresa: enviar, baixar e excluir.",
  alternates: {
    canonical: "/dashboard/file-manager",
  },
};

export default async function Page() {
  return <CompanyFiles files={(await listFiles()) ?? []} />;
}
