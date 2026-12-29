"use client";

import { clientUrls } from "@/lib/access";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import type { Receiving as ReceivingData } from "@/server/cobranca/page-data";

import { SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";
import { PixSection } from "./pix-section";

/** Onde a empresa cadastra a chave PIX dela. */
export function Receiving({ receiving }: { receiving: ReceivingData }) {
  const account = useAccount();
  const adminView = useAdminView();
  const segment = useSegment();
  const urls = clientUrls(segment, useTeamSize(), account?.hiddenModules);

  // A conta do desenvolvedor cadastra aqui a chave que recebe as mensalidades, com ou sem Cobranças no menu.
  if (!adminView && !segment.internal && !urls.has("/dashboard/cobrancas")) {
    return (
      <SettingsPanel>
        <SettingsSection title="Cobranças">
          <p className="text-muted-foreground text-sm">
            As cobranças não estão no menu da sua empresa. Se você desligou, ligue de novo na parte Módulos.
          </p>
        </SettingsSection>
      </SettingsPanel>
    );
  }

  return (
    <SettingsPanel>
      <PixSection receiving={receiving} />
    </SettingsPanel>
  );
}
