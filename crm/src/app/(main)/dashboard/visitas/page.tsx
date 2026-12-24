import type { Metadata } from "next";

import { listClients, listEvents, listRecords } from "@/server/data";

import { ModuleAgenda } from "../_components/module-agenda/module-agenda";

export const metadata: Metadata = {
  title: "Visitas",
  description: "Visitas aos imóveis marcadas na agenda.",
  alternates: { canonical: "/dashboard/visitas" },
};

export default async function Page() {
  const [saved, homes, clients] = await Promise.all([listEvents("visitas"), listRecords("imoveis"), listClients()]);
  // Imóvel já vendido ou alugado não recebe visita.
  const subjects = (homes ?? [])
    .filter((home) => home.status === "Disponível" || home.status === "Reservado")
    .map((home) => home.name);
  const people = (clients ?? []).map((client) => client.name);

  return <ModuleAgenda kind="visitas" saved={saved} suggestions={{ subjects, people }} />;
}
