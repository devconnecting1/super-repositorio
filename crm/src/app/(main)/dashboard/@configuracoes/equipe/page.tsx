import { seatsText } from "@/lib/plans";
import { getPlan } from "@/server/billing/plan";
import { isSettingsLocked } from "@/server/settings-lock";
import { listInvites, listTeam } from "@/server/team";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { Team } from "../../equipe/_components/team";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;

  const [team, invites, plan] = await Promise.all([listTeam(), listInvites(), getPlan()]);
  const seats = plan?.seats ? `Plano ${plan.name}: ${seatsText(plan.seats).toLowerCase()}.` : undefined;

  return <Team team={team} invites={invites} seats={seats} />;
}
