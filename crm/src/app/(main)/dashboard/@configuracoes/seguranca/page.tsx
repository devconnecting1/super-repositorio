import { listDevices } from "@/server/devices";
import { isSettingsLocked } from "@/server/settings-lock";
import { listTeam } from "@/server/team";

import { SettingsPanel } from "../../_components/settings/settings-form";
import { SettingsLock } from "../../_components/settings/settings-lock";
import { DeleteAccountCard } from "../../seguranca/_components/delete-account-card";
import { DevicesCard } from "../../seguranca/_components/devices-card";
import { PasswordCard } from "../../seguranca/_components/password-card";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;

  const [team, devices] = await Promise.all([listTeam(), listDevices()]);

  return (
    <>
      <SettingsPanel>
        <PasswordCard />
        <DevicesCard devices={devices} />
      </SettingsPanel>
      <DeleteAccountCard others={Math.max(0, team.length - 1)} />
    </>
  );
}
