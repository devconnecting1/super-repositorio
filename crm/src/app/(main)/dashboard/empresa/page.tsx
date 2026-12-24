import type { Metadata } from "next";

import { COMPANY_PATH } from "@/lib/settings";

import { PageTitle } from "../_components/stats";
import { CompanyCard } from "./_components/company-card";

export const metadata: Metadata = {
  title: "Empresa",
  description: "O nome, o segmento e o tamanho da equipe da sua empresa no SIGRA.",
  alternates: {
    canonical: COMPANY_PATH,
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle title="Empresa" description="O que o SIGRA sabe sobre o seu negócio." />
      <CompanyCard />
    </div>
  );
}
