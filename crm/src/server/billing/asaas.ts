// Chamadas à API do Asaas (https://docs.asaas.com). Só o servidor usa: a chave nunca vai para o navegador.

/** O que basta para falar com uma conta do Asaas: a do SIGRA ou a de uma empresa. */
export interface AsaasAuth {
  apiKey: string;
  baseUrl: string;
}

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

export function asaasBaseUrl(apiKey: string) {
  // As chaves de teste do Asaas começam com "$aact_hmlg_" e só valem no ambiente de testes.
  return apiKey.startsWith("$aact_hmlg_") ? "https://api-sandbox.asaas.com/v3" : "https://api.asaas.com/v3";
}

export async function callAsaas<T>(
  auth: AsaasAuth,
  path: string,
  body?: object,
  method: "GET" | "POST" | "PUT" | "DELETE" = body ? "POST" : "GET",
): Promise<T> {
  const response = await fetch(`${auth.baseUrl}${path}`, {
    method,
    headers: {
      access_token: auth.apiKey,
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
export async function findSubscription(config: AsaasAuth, companyId: string) {
  const path = `/subscriptions?externalReference=${encodeURIComponent(companyId)}`;
  const { data } = await callAsaas<{ data: AsaasSubscription[] }>(config, path);
  return data.find((subscription) => !subscription.deleted) ?? null;
}

export function createCustomer(
  config: AsaasAuth,
  customer: { name: string; cpfCnpj: string; email: string; mobilePhone?: string; externalReference: string },
) {
  // Os avisos automáticos do Asaas são pagos; o lembrete sai pelo botão de WhatsApp do administrador.
  return callAsaas<{ id: string }>(config, "/customers", { ...customer, notificationDisabled: true });
}

export function createSubscription(
  config: AsaasAuth,
  subscription: {
    customer: string;
    value: number;
    nextDueDate: string;
    externalReference: string;
    description: string;
  },
) {
  // UNDEFINED deixa a pessoa escolher Pix, boleto, crédito ou débito em cada fatura.
  return callAsaas<AsaasSubscription>(config, "/subscriptions", {
    ...subscription,
    billingType: "UNDEFINED",
    cycle: "MONTHLY",
  });
}

/** Muda o valor de quem já assina. A fatura em aberto passa a sair no valor novo também. */
export function updateSubscriptionValue(config: AsaasAuth, subscriptionId: string, value: number, description: string) {
  const path = `/subscriptions/${encodeURIComponent(subscriptionId)}`;
  return callAsaas<AsaasSubscription>(config, path, { value, description, updatePendingPayments: true }, "PUT");
}

export async function listPayments(config: AsaasAuth, subscriptionId: string) {
  const path = `/subscriptions/${encodeURIComponent(subscriptionId)}/payments?limit=100`;
  const { data } = await callAsaas<{ data: Payment[] }>(config, path);
  return data;
}

export function getPayment(config: AsaasAuth, paymentId: string) {
  return callAsaas<Payment>(config, `/payments/${encodeURIComponent(paymentId)}`);
}

export function getPixQrCode(config: AsaasAuth, paymentId: string) {
  const path = `/payments/${encodeURIComponent(paymentId)}/pixQrCode`;
  return callAsaas<{ encodedImage: string; payload: string }>(config, path);
}

export function getBoletoLine(config: AsaasAuth, paymentId: string) {
  const path = `/payments/${encodeURIComponent(paymentId)}/identificationField`;
  return callAsaas<{ identificationField: string }>(config, path);
}

/** Todas as assinaturas de uma empresa, para encerrar todas quando a conta é apagada. */
export async function listSubscriptions(config: AsaasAuth, companyId: string) {
  const path = `/subscriptions?externalReference=${encodeURIComponent(companyId)}&limit=100`;
  const { data } = await callAsaas<{ data: AsaasSubscription[] }>(config, path);
  return data.filter((subscription) => !subscription.deleted);
}

export function getSubscription(config: AsaasAuth, subscriptionId: string) {
  return callAsaas<AsaasSubscription>(config, `/subscriptions/${encodeURIComponent(subscriptionId)}`);
}

/** Remove a assinatura. O Asaas apaga junto as cobranças pendentes e vencidas dela; as pagas ficam. */
export function deleteSubscription(config: AsaasAuth, subscriptionId: string) {
  return callAsaas(config, `/subscriptions/${encodeURIComponent(subscriptionId)}`, undefined, "DELETE");
}

/** Para de gerar cobranças novas sem mexer nas que já existem. */
export function deactivateSubscription(config: AsaasAuth, subscriptionId: string) {
  const path = `/subscriptions/${encodeURIComponent(subscriptionId)}`;
  return callAsaas(config, path, { status: "INACTIVE" }, "PUT");
}

export function deletePayment(config: AsaasAuth, paymentId: string) {
  return callAsaas(config, `/payments/${encodeURIComponent(paymentId)}`, undefined, "DELETE");
}
