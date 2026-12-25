"use client";

import { useAccount } from "@/lib/account-context.client";
import type { Invite, TeamMember } from "@/lib/team";

import { TeamCard } from "./team-card";

export function Team({ team, invites, seats }: { team: TeamMember[]; invites: Invite[]; seats?: string }) {
  const account = useAccount();
  if (!account) return null;
  if (team.length === 0) {
    return <p className="text-muted-foreground py-5 text-sm">A equipe ainda não está disponível nesta conta.</p>;
  }
  return <TeamCard account={account} team={team} invites={invites} seats={seats} />;
}
