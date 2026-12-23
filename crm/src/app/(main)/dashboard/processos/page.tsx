import type { Metadata } from "next";

import { Records } from "../_components/records/records";

export const metadata: Metadata = {
  title: "Processos",
  description: "Processos em andamento, aguardando decisão e encerrados.",
  alternates: { canonical: "/dashboard/processos" },
};

export default function Page() {
  return <Records kind="processos" />;
}
