import type { Metadata } from "next";

import { requireAccount } from "@/server/session";

import { CompanyAnalytics } from "./_components/company-analytics";

export const metadata: Metadata = {
  title: "Análises",
  description: "De onde vêm os contatos da empresa e até onde eles chegam.",
  alternates: {
    canonical: "/dashboard/analytics",
  },
};

export default async function Page() {
  return <CompanyAnalytics account={await requireAccount()} />;
}
