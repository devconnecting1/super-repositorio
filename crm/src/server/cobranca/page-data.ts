// O que a tela de cobranças mostra sobre o recebimento por boleto e cartão.
import { isVaultReady } from "@/lib/cofre";
import { createAdminClient } from "@/lib/supabase/admin";
import { isOwner } from "@/server/billing/page-data";
import { planRefusal } from "@/server/billing/plan";
import { getSession } from "@/server/session";

export type Gateway =
  | { state: "demo" }
  /** Falta configuração no servidor (chave secreta do Supabase ou SIGRA_COFRE_KEY). */
  | { state: "closed" }
  /** locked: a frase de quando o plano da empresa não tem boleto e cartão. */
  | { state: "off"; isOwner: boolean; locked: string | null }
  | { state: "on"; accountName: string; test: boolean; isOwner: boolean; locked: string | null };

export async function getGateway(): Promise<Gateway> {
  const session = await getSession();
  if (!session) return { state: "demo" };
  if (!createAdminClient() || !isVaultReady()) return { state: "closed" };

  const account = await session.db.from("payment_accounts").select("account_name, environment").maybeSingle();
  // Sem a tabela (migração ainda não aplicada), a tela continua abrindo, só sem o link de pagamento.
  if (account.error) return { state: "closed" };
  const [owner, locked] = await Promise.all([isOwner(session), planRefusal("cobranca")]);
  if (!account.data) return { state: "off", isOwner: owner, locked };

  const { account_name: accountName, environment } = account.data;
  return { state: "on", accountName, test: environment === "testes", isOwner: owner, locked };
}
