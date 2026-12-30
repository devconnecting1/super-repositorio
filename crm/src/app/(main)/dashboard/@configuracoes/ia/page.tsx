import { headers } from "next/headers";

import { APP_CONFIG } from "@/config/app-config";
import { MCP_PATH, siteOrigin } from "@/lib/ai";
import { getAiPageData } from "@/server/ai/page-data";
import { requireAccount } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

import { SettingsLock } from "../../_components/settings/settings-lock";
import { AiSettings } from "../../ia/_components/ai-settings";

export default async function Page() {
  if (await isSettingsLocked()) return <SettingsLock />;

  await requireAccount();
  const [data, list] = await Promise.all([getAiPageData(), headers()]);

  return <AiSettings data={data} address={`${siteOrigin(list, APP_CONFIG.url)}${MCP_PATH}`} />;
}
