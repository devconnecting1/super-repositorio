import type { Metadata } from "next";

import { listTickets } from "@/server/data";

import { Board } from "../_components/board/board";

export const metadata: Metadata = {
  title: "Chamados",
  description: "Chamados abertos, em análise, em reparo e resolvidos.",
  alternates: { canonical: "/dashboard/chamados" },
};

export default async function Page() {
  return <Board kind="chamados" saved={await listTickets("chamados")} />;
}
