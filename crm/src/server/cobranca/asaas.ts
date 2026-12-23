// Chamadas na conta Asaas de cada empresa, para cobrar os clientes dela.
import { type AsaasAuth, AsaasError, callAsaas, type Payment } from "@/server/billing/asaas";

/** Avisos sobre cobranças que o SIGRA pede ao Asaas. */
export const PAYMENT_EVENTS = [
  "PAYMENT_CREATED",
  "PAYMENT_UPDATED",
  "PAYMENT_CONFIRMED",
  "PAYMENT_RECEIVED",
  "PAYMENT_OVERDUE",
  "PAYMENT_DELETED",
  "PAYMENT_RESTORED",
  "PAYMENT_REFUNDED",
  "PAYMENT_REFUND_IN_PROGRESS",
  "PAYMENT_RECEIVED_IN_CASH_UNDONE",
  "PAYMENT_CHARGEBACK_REQUESTED",
  "PAYMENT_CHARGEBACK_DISPUTE",
  "PAYMENT_AWAITING_CHARGEBACK_REVERSAL",
];

/** Situação do cadastro da conta. `general` só vira "APPROVED" depois que o Asaas confere os documentos. */
export function accountStatus(auth: AsaasAuth) {
  return callAsaas<{ general?: string }>(auth, "/myAccount/status/");
}

export function commercialInfo(auth: AsaasAuth) {
  return callAsaas<{ name?: string; companyName?: string; tradingName?: string }>(auth, "/myAccount/commercialInfo/");
}

export async function deleteWebhooksFor(auth: AsaasAuth, url: string) {
  const { data } = await callAsaas<{ data: { id: string; url: string }[] }>(auth, "/webhooks?limit=100");
  for (const webhook of data.filter((item) => item.url === url)) {
    await callAsaas(auth, `/webhooks/${encodeURIComponent(webhook.id)}`, undefined, "DELETE");
  }
}

export function createWebhook(auth: AsaasAuth, webhook: { url: string; email: string; authToken: string }) {
  return callAsaas<{ id: string }>(auth, "/webhooks", {
    ...webhook,
    name: "SIGRA",
    apiVersion: 3,
    enabled: true,
    interrupted: false,
    sendType: "SEQUENTIALLY",
    events: PAYMENT_EVENTS,
  });
}

export type Notify = "nenhum" | "email" | "whatsapp";

export async function findCustomer(auth: AsaasAuth, cpfCnpj: string) {
  const path = `/customers?cpfCnpj=${encodeURIComponent(cpfCnpj)}&limit=10`;
  const { data } = await callAsaas<{ data: { id: string; deleted?: boolean }[] }>(auth, path);
  return data.find((customer) => !customer.deleted) ?? null;
}

/** Nasce sem avisos: quem liga o que a empresa escolheu é applyNotify, para nada pago escapar. */
export function createCompanyCustomer(
  auth: AsaasAuth,
  customer: { name: string; cpfCnpj: string; email?: string; mobilePhone?: string; externalReference: string },
) {
  return callAsaas<{ id: string }>(auth, "/customers", { ...customer, notificationDisabled: true });
}

interface Notification {
  id: string;
  event: string;
}

/**
 * O Asaas cria oito avisos por cliente, por e-mail e SMS, e um deles com ligação automática (paga).
 * A ligação fica desligada sempre; o WhatsApp (pago por mensagem) só quando a empresa escolhe,
 * no aviso antes do vencimento e no de atraso. Se o ajuste falhar, os avisos ficam desligados.
 */
export async function applyNotify(auth: AsaasAuth, customerId: string, notify: Notify) {
  const id = encodeURIComponent(customerId);
  const enable = (on: boolean) => callAsaas(auth, `/customers/${id}`, { notificationDisabled: !on }, "PUT");
  await enable(notify !== "nenhum");
  if (notify === "nenhum") return;

  try {
    const { data } = await callAsaas<{ data: Notification[] }>(auth, `/customers/${id}/notifications`);
    const notifications = data.map((item) => ({
      id: item.id,
      emailEnabledForCustomer: true,
      smsEnabledForCustomer: true,
      phoneCallEnabledForCustomer: false,
      whatsappEnabledForCustomer:
        notify === "whatsapp" && (item.event === "PAYMENT_DUEDATE_WARNING" || item.event === "PAYMENT_OVERDUE"),
    }));
    await callAsaas(auth, "/notifications/batch", { customer: customerId, notifications }, "PUT");
  } catch (error) {
    await enable(false);
    throw error;
  }
}

/** A cobrança já criada para este registro do SIGRA, se uma tentativa anterior parou no meio. */
export async function findPayment(auth: AsaasAuth, chargeId: string) {
  const path = `/payments?externalReference=${encodeURIComponent(chargeId)}&limit=10`;
  const { data } = await callAsaas<{ data: Payment[] }>(auth, path);
  return data.find((payment) => !payment.deleted) ?? null;
}

/** Boleto: quem paga usa o código de barras ou o Pix (com chave Pix cadastrada na conta). */
export function createBoleto(
  auth: AsaasAuth,
  payment: { customer: string; value: number; dueDate: string; description: string; externalReference: string },
) {
  return callAsaas<Payment>(auth, "/payments", { ...payment, billingType: "BOLETO" });
}

/** Pago fora do Asaas (dinheiro, maquininha): encerra o boleto para o cliente não continuar sendo avisado. */
export function receiveInCash(auth: AsaasAuth, paymentId: string, value: number, paymentDate: string) {
  const path = `/payments/${encodeURIComponent(paymentId)}/receiveInCash`;
  return callAsaas<Payment>(auth, path, { value, paymentDate, notifyCustomer: false });
}

/** A recusa do Asaas (CPF inválido, valor mínimo) vem em português e ajuda; o resto é genérico. */
export function explainAsaas(error: unknown) {
  if (error instanceof AsaasError) {
    if (error.status === 401) return "O Asaas não aceitou a chave. Gere uma nova e ligue a conta outra vez.";
    if (error.status === 403) return "A chave não tem permissão para isso. Libere as permissões no Asaas.";
    if (error.status === 400) return error.message;
  }
  return "Não consegui falar com o Asaas. Tente de novo em instantes.";
}
