import type { Metadata } from "next";

import { listClients, listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Contratos",
  description: "Contratos em assinatura, ativos e encerrados.",
  alternates: { canonical: "/dashboard/contratos" },
};

export default async function Page() {
  const [saved, homes, clients] = await Promise.all([listRecords("contratos"), listRecords("imoveis"), listClients()]);
  const suggestions = {
    name: (clients ?? []).map((client) => client.name),
    detail: (homes ?? []).map((home) => home.name),
  };

  return <Records kind="contratos" saved={saved} suggestions={suggestions} />;
}
