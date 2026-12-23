// Sem ASAAS_API_KEY e SIGRA_MENSALIDADE a assinatura fica fechada e nada é cobrado.

export interface BillingConfig {
  apiKey: string;
  baseUrl: string;
  price: number;
  /** Chave de teste do Asaas: nenhum dinheiro de verdade entra. */
  test: boolean;
}

/** Valor da mensalidade em reais. Aceita "99", "99,90" e "99.90". */
export function monthlyPrice() {
  const text = process.env.SIGRA_MENSALIDADE?.trim() ?? "";
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(text)) return null;
  const value = Number(text.replace(",", "."));
  return value > 0 ? value : null;
}

export function billingConfig(): BillingConfig | null {
  const apiKey = process.env.ASAAS_API_KEY?.trim();
  const price = monthlyPrice();
  if (!apiKey || price === null) return null;

  // As chaves de teste do Asaas começam com "$aact_hmlg_" e só valem no ambiente de testes.
  const test = apiKey.startsWith("$aact_hmlg_");
  const baseUrl = test ? "https://api-sandbox.asaas.com/v3" : "https://api.asaas.com/v3";
  return { apiKey, baseUrl, price, test };
}
