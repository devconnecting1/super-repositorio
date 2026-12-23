import type { Metadata } from "next";

import { listCatalog } from "@/server/data";

import { Catalog } from "../_components/catalog/catalog";

export const metadata: Metadata = {
  title: "Cardápio",
  description: "Pratos, bebidas e sobremesas, com preço e o que está disponível.",
  alternates: { canonical: "/dashboard/cardapio" },
};

export default async function Page() {
  return <Catalog kind="cardapio" saved={await listCatalog("cardapio")} />;
}
