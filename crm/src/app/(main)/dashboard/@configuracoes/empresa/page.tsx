import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { CompanyCard } from "../../empresa/_components/company-card";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;
  return <CompanyCard />;
}
