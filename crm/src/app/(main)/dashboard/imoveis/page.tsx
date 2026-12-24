import type { Metadata } from "next";

import { listRecords } from "@/server/data";
import { listCovers } from "@/server/photos";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Imóveis",
  description: "Carteira de imóveis com preço e situação.",
  alternates: { canonical: "/dashboard/imoveis" },
};

export default async function Page() {
  const [saved, covers] = await Promise.all([listRecords("imoveis"), listCovers()]);
  return <Records kind="imoveis" saved={saved} covers={covers} />;
}
