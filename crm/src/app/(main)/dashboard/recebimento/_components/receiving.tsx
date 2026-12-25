"use client";

import { clientUrls } from "@/lib/access";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { NFSE_PATH } from "@/lib/nfse";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import type { Gateway } from "@/server/cobranca/page-data";
import type { NfseSetup } from "@/server/nfse/page-data";

import { SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";
import { AsaasSection } from "./asaas-section";
import { NoteDataSection } from "./note-data-section";

/** Onde a empresa liga o Asaas dela e diz o que vai em toda nota. */
export function Receiving({ gateway, note }: { gateway: Gateway; note: NfseSetup | null }) {
  const account = useAccount();
  const adminView = useAdminView();
  const urls = clientUrls(useSegment(), useTeamSize(), account?.hiddenModules);

  if (!adminView && !urls.has("/dashboard/cobrancas")) {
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
      <AsaasSection gateway={gateway} />
      {(adminView || urls.has(NFSE_PATH)) && (
        // A chave recomeça o formulário com o que ficou salvo.
        <NoteDataSection key={JSON.stringify(note?.settings)} setup={note} />
      )}
    </SettingsPanel>
  );
}
