"use client";

import { useAccount } from "@/lib/account-context.client";
import type { Invite, TeamMember } from "@/lib/team";

import { TeamCard } from "./team-card";

export function Team({ team, invites }: { team: TeamMember[]; invites: Invite[] }) {
  const account = useAccount();
  if (!account) return null;
  if (team.length === 0) {
    return <p className="text-muted-foreground text-sm">A equipe ainda não está disponível nesta conta.</p>;
  }
  return <TeamCard account={account} team={team} invites={invites} />;
}
