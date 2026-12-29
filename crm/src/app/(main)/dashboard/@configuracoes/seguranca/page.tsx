import { listDevices } from "@/server/devices";
import { listTeam } from "@/server/team";

import { SettingsPanel } from "../../_components/settings/settings-form";
import { DeleteAccountCard } from "../../seguranca/_components/delete-account-card";
import { DevicesCard } from "../../seguranca/_components/devices-card";
import { PasswordCard } from "../../seguranca/_components/password-card";

export default async function Page() {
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
