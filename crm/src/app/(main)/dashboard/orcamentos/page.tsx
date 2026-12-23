import type { Metadata } from "next";

import { listTickets } from "@/server/data";

import { Board } from "../_components/board/board";

export const metadata: Metadata = {
  title: "Orçamentos",
  description: "Orçamentos a preparar, enviados, aprovados e recusados.",
  alternates: { canonical: "/dashboard/orcamentos" },
};

export default async function Page() {
  return <Board kind="orcamentos" saved={await listTickets("orcamentos")} />;
}
