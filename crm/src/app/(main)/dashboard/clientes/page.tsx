import type { Metadata } from "next";

import { Clients } from "./_components/clients";

export const metadata: Metadata = {
  title: "Clientes",
  description: "Clientes, alunos, pacientes ou interessados, com a etapa de cada um conforme o ramo.",
  alternates: { canonical: "/dashboard/clientes" },
};

export default function Page() {
  return <Clients />;
}
