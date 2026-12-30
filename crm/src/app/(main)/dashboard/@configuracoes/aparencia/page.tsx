import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { AppearanceForm } from "../../aparencia/_components/appearance-form";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;
  return <AppearanceForm />;
}
