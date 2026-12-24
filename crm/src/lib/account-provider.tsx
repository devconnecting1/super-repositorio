"use client";

import { type ReactNode, useEffect } from "react";

import { type Account, AccountContext, AdminViewContext } from "@/lib/account-context.client";
import { rememberChoice, syncChoiceCookies } from "@/lib/segment-choice.client";

export function AccountProvider({
  account,
  adminView = false,
  children,
}: {
  account: Account | null;
  adminView?: boolean;
  children: ReactNode;
}) {
  // Com conta, vale o segmento da empresa; sem conta, o que está guardado neste navegador.
  useEffect(() => {
    if (account) rememberChoice(account.segment, account.teamSize);
    else syncChoiceCookies();
  }, [account]);

  return (
    <AccountContext.Provider value={account}>
      <AdminViewContext.Provider value={adminView}>{children}</AdminViewContext.Provider>
    </AccountContext.Provider>
  );
}
