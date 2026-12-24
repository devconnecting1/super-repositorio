import type { Metadata } from "next";

import { listClients, listEvents } from "@/server/data";

import { ModuleAgenda } from "../_components/module-agenda/module-agenda";

export const metadata: Metadata = {
  title: "Atendimentos",
  description: "Consultas, retornos e exames marcados na agenda.",
  alternates: { canonical: "/dashboard/atendimentos" },
};

export default async function Page() {
  const [saved, clients] = await Promise.all([listEvents("atendimentos"), listClients()]);
  const people = (clients ?? []).map((client) => client.name);

  return <ModuleAgenda kind="atendimentos" saved={saved} suggestions={{ people }} />;
}
