// Chamadas à API do Asaas (https://docs.asaas.com). Só o servidor usa: a chave nunca vai para o navegador.
import type { BillingConfig } from "./config";

export interface Payment {
  id: string;
  subscription?: string | null;
  value: number;
  /** "2026-01-31" */
  dueDate: string;
  status: string;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
  invoiceUrl?: string | null;
  bankSlipUrl?: string | null;
  deleted?: boolean;
}

export interface AsaasSubscription {
  id: string;
  customer: string;
  value: number;
  deleted?: boolean;
}

export class AsaasError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AsaasError";
    this.status = status;
  }
}

async function call<T>(config: BillingConfig, path: string, body?: object, method = body ? "POST" : "GET"): Promise<T> {
  const response = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      access_token: config.apiKey,
      "User-Agent": "SIGRA",
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { errors?: { description?: string }[] } | null;
    throw new AsaasError(data?.errors?.[0]?.description ?? "O Asaas não respondeu como esperado.", response.status);
  }
  return (await response.json()) as T;
}

/** A assinatura já criada para uma empresa, se existir. */
export async function findSubscription(config: BillingConfig, companyId: string) {
  const path = `/subscriptions?externalReference=${encodeURIComponent(companyId)}`;
  const { data } = await call<{ data: AsaasSubscription[] }>(config, path);
  return data.find((subscription) => !subscription.deleted) ?? null;
}

export function createCustomer(
  config: BillingConfig,
  customer: { name: string; cpfCnpj: string; email: string; mobilePhone?: string; externalReference: string },
) {
  // Os avisos automáticos do Asaas são pagos; o lembrete sai pelo botão de WhatsApp do administrador.
  return call<{ id: string }>(config, "/customers", { ...customer, notificationDisabled: true });
}

export function createSubscription(
  config: BillingConfig,
  subscription: {
    customer: string;
    value: number;
    nextDueDate: string;
    externalReference: string;
    description: string;
  },
) {
  // UNDEFINED deixa a pessoa escolher Pix, boleto, crédito ou débito em cada fatura.
  return call<AsaasSubscription>(config, "/subscriptions", {
    ...subscription,
    billingType: "UNDEFINED",
    cycle: "MONTHLY",
  });
}

/** Muda o valor de quem já assina. A fatura em aberto passa a sair no valor novo também. */
export function updateSubscriptionValue(
  config: BillingConfig,
  subscriptionId: string,
  value: number,
  description: string,
) {
  const path = `/subscriptions/${encodeURIComponent(subscriptionId)}`;
  return call<AsaasSubscription>(config, path, { value, description, updatePendingPayments: true }, "PUT");
}

export async function listPayments(config: BillingConfig, subscriptionId: string) {
  const path = `/subscriptions/${encodeURIComponent(subscriptionId)}/payments?limit=100`;
  const { data } = await call<{ data: Payment[] }>(config, path);
  return data;
}

export function getPayment(config: BillingConfig, paymentId: string) {
  return call<Payment>(config, `/payments/${encodeURIComponent(paymentId)}`);
}

export function getPixQrCode(config: BillingConfig, paymentId: string) {
  const path = `/payments/${encodeURIComponent(paymentId)}/pixQrCode`;
  return call<{ encodedImage: string; payload: string }>(config, path);
}

export function getBoletoLine(config: BillingConfig, paymentId: string) {
  const path = `/payments/${encodeURIComponent(paymentId)}/identificationField`;
  return call<{ identificationField: string }>(config, path);
}
