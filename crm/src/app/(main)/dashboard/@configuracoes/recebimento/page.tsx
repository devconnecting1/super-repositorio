import { getReceiving } from "@/server/cobranca/page-data";
import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { Receiving } from "../../recebimento/_components/receiving";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;

  return <Receiving receiving={await getReceiving()} />;
}
