// Sem ASAAS_API_KEY a assinatura fica fechada e nada é cobrado. Os preços ficam em src/lib/plans.ts.
import { asaasBaseUrl } from "./asaas";

export interface BillingConfig {
  apiKey: string;
  baseUrl: string;
  /** Chave de teste do Asaas: nenhum dinheiro de verdade entra. */
  test: boolean;
}

export function billingConfig(): BillingConfig | null {
  const apiKey = process.env.ASAAS_API_KEY?.trim();
  if (!apiKey) return null;

  const test = apiKey.startsWith("$aact_hmlg_");
  return { apiKey, baseUrl: asaasBaseUrl(apiKey), test };
}
