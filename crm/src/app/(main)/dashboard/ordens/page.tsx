import type { Metadata } from "next";

import { listTickets } from "@/server/data";

import { Board } from "../_components/board/board";

export const metadata: Metadata = {
  title: "Ordens de serviço",
  description: "Ordens de serviço aguardando, em serviço, prontas e entregues.",
  alternates: { canonical: "/dashboard/ordens" },
};

export default async function Page() {
  return <Board kind="ordens" saved={await listTickets("ordens")} />;
}
