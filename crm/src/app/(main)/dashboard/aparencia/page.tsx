import type { Metadata } from "next";

import { APPEARANCE_PATH } from "@/lib/settings";

import { PageTitle } from "../_components/stats";
import { AppearanceCard } from "./_components/appearance-card";

export const metadata: Metadata = {
  title: "Aparência",
  description: "Tema, fonte e disposição do painel do SIGRA.",
  alternates: {
    canonical: APPEARANCE_PATH,
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle title="Aparência" description="Como o painel fica neste aparelho." />
      <AppearanceCard />
    </div>
  );
}
