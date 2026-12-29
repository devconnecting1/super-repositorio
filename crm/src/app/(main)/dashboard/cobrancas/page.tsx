import type { Metadata } from "next";

import { getReceiving } from "@/server/cobranca/page-data";
import { listCharges, listClients } from "@/server/data";

import { Charges } from "./_components/charges";

export const metadata: Metadata = {
  title: "Cobranças",
  description: "Cobranças, mensalidades e honorários: o que está a receber, atrasado e pago.",
  alternates: { canonical: "/dashboard/cobrancas" },
};

export default async function Page() {
  const [charges, receiving, clients] = await Promise.all([listCharges(), getReceiving(), listClients()]);
  const clientNames = clients?.map((client) => client.name) ?? [];
  return <Charges saved={charges} receiving={receiving} clientNames={clientNames} />;
}
