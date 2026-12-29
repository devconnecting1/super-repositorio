"use client";

import { createContext, useContext } from "react";

import type { ProductId } from "@/data/products";
import type { SegmentId } from "@/data/segments";
import type { ReadyMessage } from "@/lib/messages";

/** Quem entrou com conta. O painel só abre com uma. */
export interface Account {
  userId: string;
  email: string;
  name: string;
  companyId: string;
  company: string;
  segment: SegmentId;
  teamSize: string | null;
  /** Produtos do SIGRA escolhidos no cadastro. Sem o campo, vale só o CRM. */
  products?: ProductId[];
  /** Telas que o dono tirou do menu da empresa. */
  hiddenModules?: string[];
  /** Mensagens de WhatsApp escritas pelo dono. null usa as do segmento. */
  readyMessages?: ReadyMessage[] | null;
  /** Etapas do funil e origens escritas pelo dono. null usa as do segmento. */
  stages?: string[] | null;
  origins?: string[] | null;
  /** "member" é quem entrou por convite do dono. */
  role: "owner" | "member";
  /** Modo apresentação: conta e dados fictícios. */
  presentation?: boolean;
}

export const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  return useContext(AccountContext);
}

/** Falso para o cliente e durante a apresentação. */
export const AdminViewContext = createContext(false);

export function useAdminView() {
  return useContext(AdminViewContext);
}
