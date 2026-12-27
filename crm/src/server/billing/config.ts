// Sem STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET a assinatura fica fechada e nada é cobrado. Sem o segredo do
// aviso, uma fatura paga nunca daria baixa, então a falta de um dos dois fecha tudo. Os preços ficam em
// src/lib/plans.ts.
import type Stripe from "stripe";

import { isTestKey, stripeClient } from "./stripe";

export interface BillingConfig {
  stripe: Stripe;
  webhookSecret: string;
  /** Chave de teste da Stripe: nenhum dinheiro de verdade entra. */
  test: boolean;
}

export function billingConfig(): BillingConfig | null {
  const apiKey = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!apiKey || !webhookSecret) return null;

  return { stripe: stripeClient(apiKey), webhookSecret, test: isTestKey(apiKey) };
}
