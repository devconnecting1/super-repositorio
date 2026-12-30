import { cookies } from "next/headers";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { getPresentation } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { ProfileForm } from "../../profile/_components/profile-form";
import { SampleProfile } from "../../profile/_components/sample-profile";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;

  const cookieStore = await cookies();
  // Na apresentação a tela é a do cliente, com a conta de exemplo (ver server/session.ts).
  const isAdmin = !(await getPresentation()) && isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);

  return (
    <>
      <ProfileForm />
      {isAdmin && (
        <div className="py-5">
          <SampleProfile />
        </div>
      )}
    </>
  );
}
