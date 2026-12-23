import type { Metadata } from "next";

import { Board } from "../_components/board/board";

export const metadata: Metadata = {
  title: "Ordens de serviço",
  description: "Ordens de serviço aguardando, em serviço, prontas e entregues.",
  alternates: { canonical: "/dashboard/ordens" },
};

export default function Page() {
  return <Board kind="ordens" />;
}
