import type { Metadata } from "next";

import { SECURITY_PATH } from "@/lib/settings";
import { listTeam } from "@/server/team";

import { PageTitle } from "../_components/stats";
import { DeleteAccountCard } from "./_components/delete-account-card";
import { DevicesCard } from "./_components/devices-card";
import { PasswordCard } from "./_components/password-card";

export const metadata: Metadata = {
  title: "Segurança",
  description: "Troque a senha, saia dos outros aparelhos ou exclua a sua conta do SIGRA.",
  alternates: {
    canonical: SECURITY_PATH,
  },
};

export default async function Page() {
  const team = await listTeam();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle title="Segurança" description="Senha, aparelhos e exclusão da conta." />
      <PasswordCard />
      <DevicesCard />
      <DeleteAccountCard others={Math.max(0, team.length - 1)} />
    </div>
  );
}
