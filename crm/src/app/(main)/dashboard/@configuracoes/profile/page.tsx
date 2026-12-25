import { cookies } from "next/headers";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { getPresentation } from "@/server/session";

import { ProfileForm } from "../../profile/_components/profile-form";
import { SampleProfile } from "../../profile/_components/sample-profile";

export default async function Page() {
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
