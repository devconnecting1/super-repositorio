// A conta Stripe que cada empresa ligou. A chave só é aberta no servidor.
import type Stripe from "stripe";

import { APP_CONFIG } from "@/config/app-config";
import { open } from "@/lib/cofre";
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import { stripeClient } from "@/server/billing/stripe";
import { dataAdmin } from "@/server/client-project/data";

export interface CompanyStripe {
  client: Stripe;
  /** Chave de teste: nenhum dinheiro de verdade entra. */
  test: boolean;
}

/** O endereço que a Stripe da empresa avisa quando uma cobrança muda. */
export const webhookUrl = (companyId: string) => new URL(`/api/cobrancas/stripe/${companyId}`, APP_CONFIG.url).href;

/** null quando a empresa não ligou a conta, ou quando o cofre não está configurado. */
export async function getCompanyStripe(companyId: string, given?: SupabaseAdmin | null): Promise<CompanyStripe | null> {
  const admin = given ?? (await dataAdmin(companyId));
  if (!admin) return null;
  const { data, error } = await admin
    .from("payment_accounts")
    .select("api_key_cipher, environment, webhook_secret_cipher")
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  // Sem o segredo do aviso é uma ligação antiga, de outro serviço: vale como desligada.
  const apiKey = data?.webhook_secret_cipher ? open(data.api_key_cipher, companyId) : null;
  if (!data || !apiKey) return null;
  return { client: stripeClient(apiKey), test: data.environment === "testes" };
}

/** Os avisos que o SIGRA pede à Stripe da empresa. */
export const WEBHOOK_EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  "invoice.paid",
  "invoice.voided",
  "invoice.marked_uncollectible",
  "invoice.updated",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
];

export async function removeWebhooks(client: Stripe, companyId: string) {
  const url = webhookUrl(companyId);
  const { data } = await client.webhookEndpoints.list({ limit: 100 });
  for (const endpoint of data.filter((item) => item.url === url)) await client.webhookEndpoints.del(endpoint.id);
}
