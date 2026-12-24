import type { Metadata } from "next";

import { PLANS } from "@/lib/plans";
import { getBillingPage } from "@/server/billing/page-data";
import { getPresentation, requireAccount } from "@/server/session";

import { Subscription } from "./_components/subscription";

export const metadata: Metadata = {
  title: "Assinatura",
  description: "A mensalidade do SIGRA por Pix, boleto, crédito ou débito.",
  alternates: { canonical: "/dashboard/assinatura" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  const presenting = (await getPresentation()) !== null;
  const { segment } = await requireAccount();
  // O botão "Escolher" de um cartão volta aqui com o plano no endereço.
  const { plano } = await searchParams;
  const chosen = PLANS.find((plan) => plan.id === plano)?.id;
  return <Subscription data={await getBillingPage()} presenting={presenting} segment={segment} chosen={chosen} />;
}
