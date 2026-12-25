"use client";

import { clientUrls } from "@/lib/access";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { settingsItems } from "@/navigation/sidebar/settings-items";

/** O menu de Configurações de quem entrou: some o item de uma tela que o menu da empresa não tem. */
export function useSettingsGroups() {
  const segment = useSegment();
  const teamSize = useTeamSize();
  const hidden = useAccount()?.hiddenModules;
  if (useAdminView()) return settingsItems;

  const urls = clientUrls(segment, teamSize, hidden);
  return settingsItems.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.needs || urls.has(item.needs)),
  }));
}
