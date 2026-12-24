import type { Metadata } from "next";

import { AccountProvider } from "@/lib/account-provider";
import { requireAccount } from "@/server/session";

import { OnboardingFlow } from "./_components/onboarding-flow";

export const metadata: Metadata = {
  title: "Boas-vindas",
  description: "Passo a passo depois do cadastro: ramo do negócio, prioridade, painel e primeiros passos.",
  alternates: {
    canonical: "/boas-vindas",
  },
};

export default async function BoasVindas() {
  return (
    <AccountProvider account={await requireAccount()}>
      <OnboardingFlow />
    </AccountProvider>
  );
}
