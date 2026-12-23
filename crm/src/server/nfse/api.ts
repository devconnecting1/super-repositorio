// Chamadas de nota fiscal no Asaas (https://docs.asaas.com), sempre na conta da própria empresa.
import { type AsaasAuth, AsaasError, callAsaas } from "../billing/asaas";

export interface AsaasConnection extends AsaasAuth {
  /** Conta de testes do Asaas: a nota não vale de verdade. */
  test: boolean;
}

export interface AsaasInvoice {
  id: string;
  status: string;
  statusDescription?: string | null;
  number?: string | null;
  validationCode?: string | null;
  pdfUrl?: string | null;
  xmlUrl?: string | null;
}

export interface MunicipalService {
  id: string;
  description: string;
  issTax?: number | null;
}

export interface AsaasCustomer {
  id: string;
  postalCode?: string | null;
  deleted?: boolean;
}

export interface NewCustomer {
  name: string;
  cpfCnpj: string;
  email?: string;
  postalCode?: string;
  addressNumber?: string;
  externalReference?: string;
}

export interface InvoiceRequest {
  /** Um dos dois: a cobrança já criada no Asaas, ou o cliente. */
  payment?: string;
  customer?: string;
  serviceDescription: string;
  observations: string;
  value: number;
  deductions: number;
  effectiveDate: string;
  externalReference: string;
  municipalServiceId?: string;
  municipalServiceCode?: string;
  municipalServiceName: string;
  taxes: {
    retainIss: boolean;
    iss: number;
    pis: number;
    cofins: number;
    csll: number;
    inss: number;
    ir: number;
    nbsCode?: string;
    taxSituationCode?: string;
    taxClassificationCode?: string;
    operationIndicatorCode?: string;
  };
}

const id = (value: string) => encodeURIComponent(value);

/** A empresa já preencheu os dados fiscais no Asaas? Sem eles o Asaas responde 404. */
export async function hasFiscalInfo(conn: AsaasConnection) {
  try {
    await callAsaas(conn, "/fiscalInfo");
    return true;
  } catch (error) {
    if (error instanceof AsaasError && error.status === 404) return false;
    throw error;
  }
}

/** A lista de serviços da prefeitura. No Portal Nacional ela não existe e o código é digitado. */
export async function listServices(conn: AsaasConnection) {
  const { data } = await callAsaas<{ data: MunicipalService[] }>(conn, "/fiscalInfo/services?limit=100");
  return data;
}

export async function findCustomer(conn: AsaasConnection, document: string) {
  const { data } = await callAsaas<{ data: AsaasCustomer[] }>(conn, `/customers?cpfCnpj=${id(document)}`);
  return data.find((customer) => !customer.deleted) ?? null;
}

export function createCustomer(conn: AsaasConnection, customer: NewCustomer) {
  // Os avisos automáticos do Asaas são pagos: quem emite a nota não pediu nenhum.
  return callAsaas<AsaasCustomer>(conn, "/customers", { ...customer, notificationDisabled: true });
}

export function updateCustomerAddress(
  conn: AsaasConnection,
  customerId: string,
  address: { postalCode: string; addressNumber?: string },
) {
  return callAsaas<AsaasCustomer>(conn, `/customers/${id(customerId)}`, address, "PUT");
}

export function createInvoice(conn: AsaasConnection, invoice: InvoiceRequest) {
  return callAsaas<AsaasInvoice>(conn, "/invoices", invoice);
}

/** Manda emitir agora, sem esperar o horário do agendamento. */
export function authorizeInvoice(conn: AsaasConnection, invoiceId: string) {
  return callAsaas<AsaasInvoice>(conn, `/invoices/${id(invoiceId)}/authorize`, {});
}

export function getInvoice(conn: AsaasConnection, invoiceId: string) {
  return callAsaas<AsaasInvoice>(conn, `/invoices/${id(invoiceId)}`);
}

/** Procura pela nossa referência, para saber se um pedido que ficou sem resposta chegou. */
export async function findInvoice(conn: AsaasConnection, reference: string) {
  const path = `/invoices?externalReference=${id(reference)}`;
  const { data } = await callAsaas<{ data: AsaasInvoice[] }>(conn, path);
  return data[0] ?? null;
}

export function cancelInvoice(conn: AsaasConnection, invoiceId: string) {
  return callAsaas<AsaasInvoice>(conn, `/invoices/${id(invoiceId)}/cancel`, {});
}
