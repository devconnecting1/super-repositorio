import { cookies } from "next/headers";

import { DEVELOPER_SEGMENT } from "@/data/segments";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { ADMIN_MENU_COOKIE, readAdminMenu } from "@/lib/admin-menu";
import { getPresentation, requireAccount } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { AdminMenuSwitches } from "../../modulos/_components/admin-menu-switches";
import { ModulesForm } from "../../modulos/_components/modules-form";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;

  const cookieStore = await cookies();
  // Na apresentação a tela é a que o cliente veria.
  const isAdmin = !(await getPresentation()) && isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
  const account = isAdmin ? await requireAccount() : null;

  return (
    <>
      {account && (
        <AdminMenuSwitches
          initial={readAdminMenu(cookieStore.get(ADMIN_MENU_COOKIE)?.value, account.segment === DEVELOPER_SEGMENT)}
        />
      )}
      <ModulesForm />
    </>
  );
}
