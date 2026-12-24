import { cookies } from "next/headers";

import type { Metadata } from "next";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { getPresentation } from "@/server/session";
import { listInvites, listTeam } from "@/server/team";

import { AccountSettings } from "./_components/account-settings";
import { SampleProfile } from "./_components/sample-profile";

export const metadata: Metadata = {
  title: "Perfil e empresa",
  description: "Seu nome e foto, o nome da empresa, o ramo e o tamanho da equipe.",
  alternates: {
    canonical: "/dashboard/profile",
  },
};

export default async function Page() {
  const cookieStore = await cookies();
  // Na apresentação a tela é a do cliente, com a conta de exemplo (ver server/session.ts).
  const isAdmin = !(await getPresentation()) && isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);

  const [team, invites] = await Promise.all([listTeam(), listInvites()]);

  return (
    <div className="flex flex-col gap-6">
      <AccountSettings team={team} invites={invites} />
      {isAdmin && <SampleProfile />}
    </div>
  );
}
