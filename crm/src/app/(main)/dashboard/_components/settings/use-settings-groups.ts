"use client";

import { clientUrls } from "@/lib/access";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { settingsItems } from "@/navigation/sidebar/settings-items";

/** O menu de Configurações de quem entrou: some o item de uma tela que o menu da empresa não tem. */
export function useSettingsGroups() {
  const segment = useSegment();
  const teamSize = useTeamSize();
  const account = useAccount();
  if (useAdminView()) return settingsItems;

  const urls = clientUrls(segment, teamSize, account?.hiddenModules, account?.products);
  return settingsItems.map((group) => ({
    ...group,
    // A conta do desenvolvedor cadastra a chave PIX que recebe as mensalidades, com ou sem Cobranças no menu.
    items: group.items.filter((item) => !item.needs || urls.has(item.needs) || !!segment.internal),
  }));
}
