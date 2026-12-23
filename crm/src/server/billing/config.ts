// Sem ASAAS_API_KEY a assinatura fica fechada e nada é cobrado. Os preços ficam em src/lib/plans.ts.

export interface BillingConfig {
  apiKey: string;
  baseUrl: string;
  /** Chave de teste do Asaas: nenhum dinheiro de verdade entra. */
  test: boolean;
}

export function billingConfig(): BillingConfig | null {
  const apiKey = process.env.ASAAS_API_KEY?.trim();
  if (!apiKey) return null;

  // As chaves de teste do Asaas começam com "$aact_hmlg_" e só valem no ambiente de testes.
  const test = apiKey.startsWith("$aact_hmlg_");
  const baseUrl = test ? "https://api-sandbox.asaas.com/v3" : "https://api.asaas.com/v3";
  return { apiKey, baseUrl, test };
}
