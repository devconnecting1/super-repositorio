import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Processos",
  description: "Processos em andamento, aguardando decisão e encerrados.",
  alternates: { canonical: "/dashboard/processos" },
};

export default async function Page() {
  return <Records kind="processos" saved={await listRecords("processos")} />;
}
