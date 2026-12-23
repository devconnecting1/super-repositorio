import type { Metadata } from "next";

import { getGateway } from "@/server/cobranca/page-data";
import { listCharges, listClients } from "@/server/data";
import { listNotedCharges } from "@/server/nfse/page-data";

import { Charges } from "./_components/charges";

export const metadata: Metadata = {
  title: "Cobranças",
  description: "Cobranças, mensalidades e honorários: o que está a receber, atrasado e pago.",
  alternates: { canonical: "/dashboard/cobrancas" },
};

export default async function Page() {
  const [charges, gateway, clients, noted] = await Promise.all([
    listCharges(),
    getGateway(),
    listClients(),
    listNotedCharges(),
  ]);
  const clientNames = clients?.map((client) => client.name) ?? [];
  return <Charges saved={charges} gateway={gateway} clientNames={clientNames} noted={noted ?? []} />;
}
