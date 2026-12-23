import type { Metadata } from "next";

import { listEvents } from "@/server/data";

import { ModuleAgenda } from "../_components/module-agenda/module-agenda";

export const metadata: Metadata = {
  title: "Visitas",
  description: "Visitas aos imóveis marcadas na agenda.",
  alternates: { canonical: "/dashboard/visitas" },
};

export default async function Page() {
  return <ModuleAgenda kind="visitas" saved={await listEvents("visitas")} />;
}
