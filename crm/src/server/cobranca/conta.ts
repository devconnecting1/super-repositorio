// A conta Asaas que cada empresa ligou. A chave só é aberta no servidor.
import { APP_CONFIG } from "@/config/app-config";
import { open } from "@/lib/cofre";
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import { type AsaasAuth, asaasBaseUrl } from "@/server/billing/asaas";
import { dataAdmin } from "@/server/client-project/data";

import type { Notify } from "./asaas";

export interface CompanyAsaas extends AsaasAuth {
  /** Conta de testes (sandbox): nenhum dinheiro de verdade entra. */
  test: boolean;
  notify: Notify;
}

/** O endereço que o Asaas da empresa avisa quando um boleto muda. */
export const webhookUrl = (companyId: string) => new URL(`/api/cobrancas/asaas/${companyId}`, APP_CONFIG.url).href;

export function companyAuth(apiKey: string) {
  return { apiKey, baseUrl: asaasBaseUrl(apiKey) };
}

/** null quando a empresa não ligou a conta, ou quando o cofre não está configurado. */
export async function getCompanyAsaas(companyId: string, given?: SupabaseAdmin | null) {
  const admin = given ?? (await dataAdmin(companyId));
  if (!admin) return null;
  const { data, error } = await admin
    .from("payment_accounts")
    .select("api_key_cipher, environment, notify")
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const apiKey = data && open(data.api_key_cipher, companyId);
  if (!apiKey) return null;
  return { ...companyAuth(apiKey), test: data.environment === "testes", notify: data.notify } satisfies CompanyAsaas;
}
