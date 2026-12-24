"use client";

import type { ReactNode } from "react";

import { AccountContext } from "@/lib/account-context.client";
import { presentationAccount } from "@/lib/presentation";

/** A pessoa fictícia do perfil de exemplo, para não misturar o nome e o e-mail da conta com dados inventados. */
export function SamplePerson({ children }: { children: ReactNode }) {
  return <AccountContext.Provider value={presentationAccount("outro")}>{children}</AccountContext.Provider>;
}
