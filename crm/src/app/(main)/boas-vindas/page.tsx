import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { AccountProvider } from "@/lib/account-provider";
import { getPresentation, requireAccount } from "@/server/session";

import { OnboardingFlow } from "./_components/onboarding-flow";

export const metadata: Metadata = {
  title: "Boas-vindas",
  description: "Passo a passo depois do cadastro: segmento do negócio, prioridade, painel e primeiros passos.",
  alternates: {
    canonical: "/boas-vindas",
  },
};

export default async function BoasVindas() {
  // As boas-vindas gravam o segmento na empresa: não fazem parte da apresentação.
  if (await getPresentation()) redirect("/dashboard/default");

  const account = await requireAccount();
  // Quem entrou por convite não escolhe o segmento: isso é do dono.
  if (account.role !== "owner") redirect("/dashboard/default");

  return (
    <AccountProvider account={account}>
      <OnboardingFlow />
    </AccountProvider>
  );
}
