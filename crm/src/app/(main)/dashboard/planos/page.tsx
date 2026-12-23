import type { Metadata } from "next";

import { listCatalog } from "@/server/data";

import { Catalog } from "../_components/catalog/catalog";

export const metadata: Metadata = {
  title: "Planos",
  description: "Planos com valor, período e situação.",
  alternates: { canonical: "/dashboard/planos" },
};

export default async function Page() {
  return <Catalog kind="planos" saved={await listCatalog("planos")} />;
}
