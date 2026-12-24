import Link from "next/link";

import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { siWhatsapp } from "simple-icons";

import { PlanCards } from "@/components/plan-cards";
import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/config/app-config";
import { TRIAL_DAYS } from "@/lib/billing";
import { billingConfig } from "@/server/billing/config";

import { Footer } from "../_components/footer";
import { LandingHeader } from "../_components/landing-header";
import styles from "../landing.module.css";

export const metadata: Metadata = {
  title: "Planos e preços",
  description: "Os planos do SIGRA, quanto custa cada um por mês e o que inclui.",
  alternates: { canonical: "/precos" },
};

export default function Page() {
  // O teste grátis só existe com a assinatura aberta.
  const open = billingConfig() !== null;

  return (
    <main className={`${styles.landing} bg-background text-foreground min-h-screen`} data-landing-page>
      <div className="@container mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:gap-8 sm:p-6 md:p-8">
        <LandingHeader />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl">Planos e preços</h1>
          <p className="text-muted-foreground text-sm leading-6 sm:text-base">
            Um valor por mês, uma conta, um segmento (Imobiliária, Clínica, Escola e outros).{" "}
            {open
              ? `Contas novas têm ${TRIAL_DAYS} dias grátis, sem cartão.`
              : "A assinatura ainda não abriu: por enquanto, nada é cobrado."}
          </p>
        </div>
        <PlanCards />
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Button asChild>
            <Link href="/auth/v2/register" prefetch={false}>
              <UserPlus aria-hidden="true" data-icon="inline-start" />
              Criar conta
            </Link>
          </Button>
          <Button asChild variant="outline">
            <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer">
              <SimpleIcon icon={siWhatsapp} aria-hidden className="size-4 fill-current" />
              Falar pelo WhatsApp
            </a>
          </Button>
        </div>
        <Separator />
        <Footer />
      </div>
    </main>
  );
}
