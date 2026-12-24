import { cookies } from "next/headers";

import type { Metadata } from "next";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { getPresentation } from "@/server/session";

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
  // Na apresentação o perfil de quem apresenta fica escondido: aparece só o de exemplo.
  if (await getPresentation()) return <SampleProfile presenting />;

  const cookieStore = await cookies();
  const isAdmin = isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);

  return (
    <div className="flex flex-col gap-6">
      <AccountSettings />
      {isAdmin && <SampleProfile />}
    </div>
  );
}
