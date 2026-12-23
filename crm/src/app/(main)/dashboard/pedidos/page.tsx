import type { Metadata } from "next";

import { listTickets } from "@/server/data";

import { Board } from "../_components/board/board";

export const metadata: Metadata = {
  title: "Pedidos",
  description: "O caminho de cada pedido, da chegada à entrega.",
  alternates: { canonical: "/dashboard/pedidos" },
};

export default async function Page() {
  return <Board kind="pedidos" saved={await listTickets("pedidos")} />;
}
