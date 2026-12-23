import type { Metadata } from "next";

import { Logistics } from "./_components/logistics";

// Import this stylesheet in any page or component that renders country flag classes.
import "@/styles/flag-icons/flags.css";

export const metadata: Metadata = {
  title: "Painel de logística com shadcn/ui",
  description: "Conheça um painel de logística com rastreio, status das entregas, mapa das rotas, carga e transporte.",
  alternates: {
    canonical: "/dashboard/logistics",
  },
};

export default function Page() {
  return <Logistics />;
}
