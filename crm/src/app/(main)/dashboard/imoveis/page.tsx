import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Imóveis",
  description: "Carteira de imóveis com preço e situação.",
  alternates: { canonical: "/dashboard/imoveis" },
};

export default async function Page() {
  return <Records kind="imoveis" saved={await listRecords("imoveis")} />;
}
