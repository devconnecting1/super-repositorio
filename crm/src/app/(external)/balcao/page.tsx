import type { Metadata } from "next";

import { Separator } from "@/components/ui/separator";

import styles from "../landing.module.css";
import { BalcaoClosing } from "./_components/balcao-closing";
import { BalcaoHeader } from "./_components/balcao-header";
import { BalcaoHero } from "./_components/balcao-hero";
import { ChannelList } from "./_components/channel-list";
import { Features } from "./_components/features";
import { Questions } from "./_components/questions";
import { Steps } from "./_components/steps";

const TITLE = "SIGRA Balcão: todas as conversas num lugar só";
const DESCRIPTION =
  "Caixa de entrada para a equipe, com WhatsApp, Instagram, Messenger, e-mail e outros canais, ligada aos clientes do SIGRA. Em breve.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/balcao" },
  openGraph: {
    type: "website",
    siteName: "SIGRA Balcão",
    locale: "pt_BR",
    url: "/balcao",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function Page() {
  return (
    <main className={`${styles.landing} bg-background text-foreground min-h-screen`} data-landing-page>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 p-4 sm:gap-14 sm:p-6 md:p-8">
        <BalcaoHeader />
        <BalcaoHero />
        <Separator />
        <ChannelList />
        <Separator />
        <Features />
        <Separator />
        <Steps />
        <Separator />
        <Questions />
        <BalcaoClosing />
      </div>
    </main>
  );
}
