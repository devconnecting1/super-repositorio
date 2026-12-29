import Link from "next/link";

import type { Metadata } from "next";

import { PlanCards } from "@/components/plan-cards";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { TRIAL_DAYS } from "@/lib/billing";
import { planSegments } from "@/lib/plan-segments";
import { sigraPix } from "@/server/billing/config";

import { Footer } from "../_components/footer";
import { LandingHeader } from "../_components/landing-header";
import styles from "../landing.module.css";

export const metadata: Metadata = {
  title: "Planos e preços",
  description: "Os planos do SIGRA, quanto custa cada um por mês e o que inclui.",
  alternates: { canonical: "/precos" },
};

export default async function Page() {
  // O teste grátis só existe com a assinatura aberta.
  const open = (await sigraPix()) !== null;
  const signUp = (
    <Button asChild className="w-full">
      <Link href="/auth/v2/register" prefetch={false}>
        Criar conta
      </Link>
    </Button>
  );

  return (
    <main className={`${styles.landing} bg-background text-foreground min-h-screen`} data-landing-page>
      <div className="@container mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 md:p-8">
        <LandingHeader />
        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="text-3xl leading-snug font-medium tracking-tight text-balance sm:text-4xl">Planos e preços</h1>
          <p className="text-muted-foreground max-w-xl text-sm leading-6 text-balance sm:text-base">
            Um valor por mês para a empresa toda.{" "}
            {open
              ? `Contas novas têm ${TRIAL_DAYS} dias grátis, sem cartão.`
              : "A assinatura ainda não abriu: por enquanto, nada é cobrado."}
          </p>
        </div>
        {/* A Imobiliária é o primeiro foco, então a página abre nela. */}
        <PlanCards
          segments={planSegments()}
          initial="imobiliaria"
          recommended="profissional"
          actions={{ essencial: signUp, profissional: signUp, avancado: signUp }}
        />
        <Separator />
        <Footer />
      </div>
    </main>
  );
}
