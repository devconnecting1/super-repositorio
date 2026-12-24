import type { Metadata } from "next";

import { getBillingPage } from "@/server/billing/page-data";
import { getPresentation } from "@/server/session";

import { Subscription } from "./_components/subscription";

export const metadata: Metadata = {
  title: "Assinatura",
  description: "A mensalidade do SIGRA por Pix, boleto, crédito ou débito.",
  alternates: { canonical: "/dashboard/assinatura" },
};

export default async function Page() {
  const presenting = (await getPresentation()) !== null;
  return <Subscription data={await getBillingPage()} presenting={presenting} />;
}
