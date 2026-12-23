import type { Metadata } from "next";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Imóveis",
  description: "Carteira de imóveis com preço e situação.",
  alternates: { canonical: "/dashboard/imoveis" },
};

export default function Page() {
  return <Records kind="imoveis" />;
}
