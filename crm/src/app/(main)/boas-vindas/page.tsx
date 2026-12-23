import type { Metadata } from "next";

import { OnboardingFlow } from "./_components/onboarding-flow";

export const metadata: Metadata = {
  title: "Boas-vindas",
  description: "Passo a passo depois do cadastro: ramo do negócio, prioridade, painel e primeiros passos.",
  alternates: {
    canonical: "/boas-vindas",
  },
};

export default function BoasVindas() {
  return <OnboardingFlow />;
}
