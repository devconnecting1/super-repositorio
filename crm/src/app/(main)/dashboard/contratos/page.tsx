import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Contratos",
  description: "Contratos em assinatura, ativos e encerrados.",
  alternates: { canonical: "/dashboard/contratos" },
};

export default async function Page() {
  return <Records kind="contratos" saved={await listRecords("contratos")} />;
}
