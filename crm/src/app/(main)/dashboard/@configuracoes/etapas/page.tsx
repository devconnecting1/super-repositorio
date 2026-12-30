import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { PipelineForm } from "../../etapas/_components/pipeline-form";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;
  return <PipelineForm />;
}
