import type { Metadata } from "next";

import { listEvents } from "@/server/data";

import { ModuleAgenda } from "../_components/module-agenda/module-agenda";

export const metadata: Metadata = {
  title: "Atendimentos",
  description: "Consultas, retornos e exames marcados na agenda.",
  alternates: { canonical: "/dashboard/atendimentos" },
};

export default async function Page() {
  return <ModuleAgenda kind="atendimentos" saved={await listEvents("atendimentos")} />;
}
