"use client";

import { createContext, useContext } from "react";

import type { SegmentId } from "@/data/segments";

/** Quem entrou com conta. Sem conta, as telas mostram a demonstração. */
export interface Account {
  userId: string;
  email: string;
  name: string;
  companyId: string;
  company: string;
  segment: SegmentId;
  teamSize: string | null;
}

export const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  return useContext(AccountContext);
}
