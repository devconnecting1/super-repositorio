import type { Metadata } from "next";

import { listCatalog } from "@/server/data";

import { Catalog } from "../_components/catalog/catalog";

export const metadata: Metadata = {
  title: "Serviços",
  description: "Serviços com preço, duração e situação.",
  alternates: { canonical: "/dashboard/servicos" },
};

export default async function Page() {
  return <Catalog kind="servicos" saved={await listCatalog("servicos")} />;
}
