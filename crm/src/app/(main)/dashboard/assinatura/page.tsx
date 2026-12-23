import type { Metadata } from "next";

import { getBillingPage } from "@/server/billing/page-data";

import { Subscription } from "./_components/subscription";

export const metadata: Metadata = {
  title: "Assinatura",
  description: "A mensalidade do SIGRA por Pix, boleto, crédito ou débito.",
  alternates: { canonical: "/dashboard/assinatura" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ tela?: string }> }) {
  const { tela } = await searchParams;
  return <Subscription data={await getBillingPage(tela)} />;
}
