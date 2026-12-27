"use client";

import { clientUrls } from "@/lib/access";
import { useAccount, useAdminView } from "@/lib/account-context.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import type { Gateway } from "@/server/cobranca/page-data";

import { SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";
import { StripeSection } from "./stripe-section";

/** Onde a empresa liga a Stripe dela. */
export function Receiving({ gateway }: { gateway: Gateway }) {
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
      <StripeSection gateway={gateway} />
    </SettingsPanel>
  );
}
