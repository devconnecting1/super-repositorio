import { cookies } from "next/headers";

import type { Metadata } from "next";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { PROFILE_PATH } from "@/lib/settings";
import { getPresentation } from "@/server/session";

import { PageTitle } from "../_components/stats";
import { ProfileCard } from "./_components/profile-card";
import { SampleProfile } from "./_components/sample-profile";

export const metadata: Metadata = {
  title: "Perfil",
  description: "Seu nome e foto no SIGRA.",
  alternates: {
    canonical: PROFILE_PATH,
  },
};

export default async function Page() {
  const cookieStore = await cookies();
  // Na apresentação a tela é a do cliente, com a conta de exemplo (ver server/session.ts).
  const isAdmin = !(await getPresentation()) && isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle title="Perfil" description="Como você aparece no SIGRA." />
      <ProfileCard />
      {isAdmin && <SampleProfile />}
    </div>
  );
}
