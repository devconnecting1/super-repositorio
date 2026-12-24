import type { Metadata } from "next";

import { TEAM_PATH } from "@/lib/settings";
import { listInvites, listTeam } from "@/server/team";

import { PageTitle } from "../_components/stats";
import { Team } from "./_components/team";

export const metadata: Metadata = {
  title: "Equipe",
  description: "Quem usa o SIGRA na sua empresa: convites e acessos.",
  alternates: {
    canonical: TEAM_PATH,
  },
};

export default async function Page() {
  const [team, invites] = await Promise.all([listTeam(), listInvites()]);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle title="Equipe" description="Quem usa o SIGRA na sua empresa." />
      <Team team={team} invites={invites} />
    </div>
  );
}
