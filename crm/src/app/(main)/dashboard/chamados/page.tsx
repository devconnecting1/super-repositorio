import type { Metadata } from "next";

import { Board } from "../_components/board/board";

export const metadata: Metadata = {
  title: "Chamados",
  description: "Chamados abertos, em análise, em reparo e resolvidos.",
  alternates: { canonical: "/dashboard/chamados" },
};

export default function Page() {
  return <Board kind="chamados" />;
}
