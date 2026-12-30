import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { MessagesForm } from "../../mensagens/_components/messages-form";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;
  return <MessagesForm />;
}
