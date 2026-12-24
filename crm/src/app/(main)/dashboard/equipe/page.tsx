import type { Metadata } from "next";

import { seatsText } from "@/lib/plans";
import { TEAM_PATH } from "@/lib/settings";
import { getPlan } from "@/server/billing/plan";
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
  const [team, invites, plan] = await Promise.all([listTeam(), listInvites(), getPlan()]);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle title="Equipe" description="Quem usa o SIGRA na sua empresa." />
      {plan?.seats && (
        <p className="text-muted-foreground text-sm">
          Plano {plan.name}: {seatsText(plan.seats).toLowerCase()}.
        </p>
      )}
      <Team team={team} invites={invites} />
    </div>
  );
}
