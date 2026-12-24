import type { Metadata } from "next";

import { requireAccount } from "@/server/session";

import { CompanyFinance } from "./_components/company-finance";

export const metadata: Metadata = {
  title: "Finanças",
  description: "Valores de contratos, cobranças e vendas da empresa.",
  alternates: {
    canonical: "/dashboard/finance",
  },
};

export default async function Page() {
  return <CompanyFinance account={await requireAccount()} />;
}
