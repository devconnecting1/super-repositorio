// Emite, atualiza e cancela a nota. Quem grava no banco é recebido de fora (NoteStore).
import type { NfseStatus } from "../../lib/nfse";
import { AsaasError } from "../billing/asaas";
import {
  type AsaasConnection,
  type AsaasInvoice,
  authorizeInvoice,
  cancelInvoice,
  createCustomer,
  createInvoice,
  findCustomer,
  findInvoice,
  getInvoice,
  type InvoiceRequest,
  updateCustomerAddress,
} from "./api";

export interface NfseSettings {
  serviceId: string;
  serviceCode: string;
  serviceName: string;
  issRate: number;
  retainIss: boolean;
  nbsCode: string;
  taxSituationCode: string;
  taxClassificationCode: string;
  operationIndicatorCode: string;
  observations: string;
}

export interface EmitInput {
  chargeId: string;
  person: string;
  description: string;
  value: number;
  /** A cobrança no Asaas, quando ela já tem boleto: a nota sai ligada a ela. */
  paymentId?: string;
  /** Cliente que já existe no Asaas da empresa, quando ninguém digitou outro documento. */
  customerId?: string;
  /** Guarda o cliente recém-criado, para a cobrança reaproveitar. */
  onCustomerCreated?: (customerId: string) => Promise<void>;
  /** CPF ou CNPJ já limpo e conferido. Vai para o Asaas e não é guardado aqui. Vazio nos dois casos acima. */
  document: string;
  email: string;
  postalCode: string;
  addressNumber: string;
}

export interface NewNote {
  chargeId: string;
  person: string;
  description: string;
  value: number;
  issueDate: string;
  test: boolean;
}

export interface NotePatch {
  status?: NfseStatus;
  asaasInvoiceId?: string;
  number?: string;
  validationCode?: string;
  pdfUrl?: string;
  xmlUrl?: string;
  message?: string;
}

export interface NoteStore {
  /** Guarda o pedido antes de falar com o Asaas. null quando a cobrança já tem uma nota valendo. */
  reserve(note: NewNote): Promise<string | null>;
  update(id: string, patch: NotePatch): Promise<void>;
}

export type NoteResult = { ok: true } | { ok: false; error: string };

const UNAVAILABLE = "Não consegui falar com o Asaas. Nenhuma nota foi pedida; tente de novo.";
const UNCONFIRMED = "O Asaas não confirmou. Abra Notas fiscais e toque em Atualizar antes de tentar de novo.";

const STATUS: Record<string, NfseStatus> = {
  SCHEDULED: "agendada",
  SYNCHRONIZED: "enviada",
  AUTHORIZED: "emitida",
  PROCESSING_CANCELLATION: "cancelando",
  CANCELED: "cancelada",
  CANCELLATION_DENIED: "cancelamento_negado",
  ERROR: "erro",
};

const clip = (text: string | null | undefined) => (text ?? "").trim().slice(0, 500);

/** O link vem do Asaas ou da prefeitura; só entra na tela se for https. */
function httpsUrl(url: string | null | undefined) {
  if (!url || !URL.canParse(url)) return "";
  const { protocol, href } = new URL(url);
  return protocol === "https:" ? href : "";
}

export function fromInvoice(invoice: AsaasInvoice): NotePatch {
  const status = STATUS[invoice.status];
  return {
    asaasInvoiceId: invoice.id,
    ...(status && { status }),
    number: invoice.number ?? "",
    validationCode: invoice.validationCode ?? "",
    pdfUrl: httpsUrl(invoice.pdfUrl),
    xmlUrl: httpsUrl(invoice.xmlUrl),
    // Na fila, o motivo que já estava guardado continua: é o que explica a demora.
    ...(status !== "agendada" && {
      message: status === "erro" || status === "cancelamento_negado" ? clip(invoice.statusDescription) : "",
    }),
  };
}

/** A recusa do Asaas vem em português e diz o que falta; falha de rede vira uma frase nossa. */
function refusal(error: unknown) {
  return error instanceof AsaasError && error.status >= 400 && error.status < 500 ? clip(error.message) : null;
}

/** De quem é a nota: a cobrança do Asaas já diz; senão, um cliente conhecido ou o documento digitado. */
async function recipient(conn: AsaasConnection, input: EmitInput) {
  if (input.paymentId) return { payment: input.paymentId };
  if (input.customerId && !input.document) return { customer: input.customerId };
  return { customer: await ensureCustomer(conn, input) };
}

async function ensureCustomer(conn: AsaasConnection, input: EmitInput) {
  const found = await findCustomer(conn, input.document);
  const address = input.postalCode
    ? { postalCode: input.postalCode, ...(input.addressNumber && { addressNumber: input.addressNumber }) }
    : null;
  if (!found) {
    const email = input.email ? { email: input.email } : {};
    const customer = await createCustomer(conn, {
      name: input.person,
      cpfCnpj: input.document,
      ...email,
      ...address,
    });
    // Perder a ligação não impede a nota: no máximo o CPF é pedido de novo.
    await input.onCustomerCreated?.(customer.id).catch(() => undefined);
    return customer.id;
  }
  // Cliente que já existe no Asaas só ganha o endereço quando não tinha nenhum.
  if (address && !found.postalCode) await updateCustomerAddress(conn, found.id, address);
  return found.id;
}

export function invoiceRequest(
  settings: NfseSettings,
  input: EmitInput,
  to: Pick<InvoiceRequest, "payment" | "customer">,
  reference: string,
  today: string,
): InvoiceRequest {
  const reform = {
    nbsCode: settings.nbsCode,
    taxSituationCode: settings.taxSituationCode,
    taxClassificationCode: settings.taxClassificationCode,
    operationIndicatorCode: settings.operationIndicatorCode,
  };
  return {
    ...to,
    serviceDescription: input.description,
    observations: settings.observations || input.description,
    value: input.value,
    deductions: 0,
    effectiveDate: today,
    externalReference: reference,
    ...(settings.serviceId
      ? { municipalServiceId: settings.serviceId }
      : { municipalServiceCode: settings.serviceCode }),
    municipalServiceName: settings.serviceName,
    taxes: {
      retainIss: settings.retainIss,
      iss: settings.issRate,
      // Retenções federais ficam zeradas: é o caso de MEI e Simples Nacional.
      pis: 0,
      cofins: 0,
      csll: 0,
      inss: 0,
      ir: 0,
      ...Object.fromEntries(Object.entries(reform).filter(([, value]) => value)),
    },
  };
}

export async function emitNote(
  conn: AsaasConnection,
  store: NoteStore,
  settings: NfseSettings,
  input: EmitInput,
  today: string,
): Promise<NoteResult> {
  const note = await store.reserve({
    chargeId: input.chargeId,
    person: input.person,
    description: input.description,
    value: input.value,
    issueDate: today,
    test: conn.test,
  });
  if (!note) return { ok: false, error: "Essa cobrança já tem uma nota. Veja em Notas fiscais." };

  let to: Pick<InvoiceRequest, "payment" | "customer">;
  try {
    to = await recipient(conn, input);
  } catch (error) {
    const message = refusal(error) ?? UNAVAILABLE;
    await store.update(note, { status: "erro", message });
    return { ok: false, error: message };
  }

  let invoice: AsaasInvoice;
  try {
    invoice = await createInvoice(conn, invoiceRequest(settings, input, to, note, today));
  } catch (error) {
    const message = refusal(error);
    if (message) {
      await store.update(note, { status: "erro", message });
      return { ok: false, error: message };
    }
    // Sem resposta: a nota pode ter sido criada. Pergunta antes de dizer que não saiu.
    const found = await findInvoice(conn, note).catch(() => null);
    if (!found) return { ok: false, error: UNCONFIRMED };
    invoice = found;
  }
  await store.update(note, { status: "agendada", ...fromInvoice(invoice) });

  try {
    await store.update(note, fromInvoice(await authorizeInvoice(conn, invoice.id)));
  } catch (error) {
    // A nota está agendada para hoje: o Asaas ainda a envia. O motivo fica à vista.
    await store.update(note, { message: refusal(error) ?? "" });
  }
  return { ok: true };
}

export interface PendingNote {
  id: string;
  asaasInvoiceId: string | null;
  createdAt: string;
}

/** Tempo para um pedido sem resposta aparecer no Asaas antes de ser dado como perdido. */
const LOST_AFTER_MS = 5 * 60_000;

export async function refreshNote(conn: AsaasConnection, store: NoteStore, note: PendingNote, now = Date.now()) {
  if (note.asaasInvoiceId) {
    await store.update(note.id, fromInvoice(await getInvoice(conn, note.asaasInvoiceId)));
    return;
  }
  const found = await findInvoice(conn, note.id);
  if (found) await store.update(note.id, { status: "agendada", ...fromInvoice(found) });
  else if (now - Date.parse(note.createdAt) > LOST_AFTER_MS) {
    await store.update(note.id, { status: "erro", message: "A nota não chegou ao Asaas. Pode emitir de novo." });
  }
}

export async function cancelNote(
  conn: AsaasConnection,
  store: NoteStore,
  note: { id: string; asaasInvoiceId: string },
): Promise<NoteResult> {
  try {
    await store.update(note.id, fromInvoice(await cancelInvoice(conn, note.asaasInvoiceId)));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: refusal(error) ?? "Não consegui falar com o Asaas. A nota continua como estava." };
  }
}
