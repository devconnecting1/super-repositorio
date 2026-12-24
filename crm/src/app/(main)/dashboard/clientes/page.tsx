import type { Metadata } from "next";

import { listPeople } from "@/server/data";
import { listTeam } from "@/server/team";

import { Clients } from "./_components/clients";

export const metadata: Metadata = {
  title: "Clientes",
  description: "Clientes, alunos, pacientes ou interessados, com a etapa de cada um conforme o segmento.",
  alternates: { canonical: "/dashboard/clientes" },
};

export default async function Page() {
  const [saved, team] = await Promise.all([listPeople(), listTeam()]);
  return <Clients saved={saved} team={team} />;
}
