// O que a tela de cobranças mostra sobre o recebimento por Pix e boleto.
import { isVaultReady } from "@/lib/cofre";
import { createAdminClient } from "@/lib/supabase/admin";
import { isOwner } from "@/server/billing/page-data";
import { planRefusal } from "@/server/billing/plan";
import { getSession } from "@/server/session";

import type { Notify } from "./asaas";

export type Gateway =
  | { state: "demo" }
  /** Falta configuração no servidor (chave secreta do Supabase ou SIGRA_COFRE_KEY). */
  | { state: "closed" }
  /** locked: a frase de quando o plano da empresa não tem Pix e boleto. */
  | { state: "off"; isOwner: boolean; locked: string | null }
  | { state: "on"; accountName: string; test: boolean; notify: Notify; isOwner: boolean; locked: string | null };

export async function getGateway(): Promise<Gateway> {
  const session = await getSession();
  if (!session) return { state: "demo" };
  if (!createAdminClient() || !isVaultReady()) return { state: "closed" };

  const account = await session.supabase
    .from("payment_accounts")
    .select("account_name, environment, notify")
    .maybeSingle();
  // Sem a tabela (migração ainda não aplicada), a tela continua abrindo, só sem o boleto.
  if (account.error) return { state: "closed" };
  const [owner, locked] = await Promise.all([isOwner(session), planRefusal("pix")]);
  if (!account.data) return { state: "off", isOwner: owner, locked };

  const { account_name: accountName, environment, notify } = account.data;
  return { state: "on", accountName, test: environment === "testes", notify, isOwner: owner, locked };
}
