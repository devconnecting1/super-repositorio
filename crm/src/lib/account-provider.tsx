"use client";

import { type ReactNode, useEffect } from "react";

import { type Account, AccountContext } from "@/lib/account-context.client";
import { rememberChoice, syncChoiceCookies } from "@/lib/segment-choice.client";

export function AccountProvider({ account, children }: { account: Account | null; children: ReactNode }) {
  // Com conta, vale o ramo da empresa; sem conta, o que está guardado neste navegador.
  useEffect(() => {
    if (account) rememberChoice(account.segment, account.teamSize);
    else syncChoiceCookies();
  }, [account]);

  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>;
}
