import type { ReactNode } from "react";

import { getInvoiceDays, getTrialState } from "@/server/billing/state";

import { SettingsDialog } from "../_components/settings/settings-dialog";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const [overdueDays, { trial }] = await Promise.all([getInvoiceDays(), getTrialState()]);
  return (
    <SettingsDialog overdueDays={overdueDays} trial={trial}>
      {children}
    </SettingsDialog>
  );
}
