import type { Metadata } from "next";

import { listRecords } from "@/server/data";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Processos",
  description: "Processos em andamento, aguardando decisão e encerrados.",
  alternates: { canonical: "/dashboard/processos" },
};

export default async function Page() {
  const [saved, deadlines] = await Promise.all([listRecords("processos"), listRecords("prazos")]);
  return <Records kind="processos" saved={saved} deadlines={deadlines} />;
}
