import type { Metadata } from "next";

import { companyData } from "@/server/company-data";
import { requireAccount } from "@/server/session";

import { CompanyFunnel } from "./_components/company-funnel";

export const metadata: Metadata = {
  title: "Funil",
  description: "As pessoas da sua empresa em cada etapa, do primeiro contato ao fechamento.",
  alternates: {
    canonical: "/dashboard/crm",
  },
};

export default async function Page() {
  const account = await requireAccount();
  const data = await companyData();
  return (
    <CompanyFunnel segmentId={account.segment} clients={(await data.listClients()) ?? []} demo={account.presentation} />
  );
}
