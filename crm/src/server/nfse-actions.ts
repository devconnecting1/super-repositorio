"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { todayInBrazil } from "@/lib/brazil-date";
import { canCancelNote, cleanDocument, isValidDocument, NFSE_PATH } from "@/lib/nfse";
import { getCompanyAsaas } from "@/server/cobranca/conta";

import { isOwner } from "./billing/page-data";
import { planRefusal } from "./billing/plan";
import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { dataAdmin } from "./client-project/data";
import type { SaveResult } from "./data-actions";
import { knownCustomer, linkCustomer } from "./nfse/customers";
import { cancelNote, emitNote } from "./nfse/emit";
import { getSettings, refreshPending } from "./nfse/page-data";
import { noteStore } from "./nfse/store";
import { getSession } from "./session";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const INVALID = "Confira os campos e tente de novo.";
const FAILED = "Não consegui agora. Tente de novo.";
const NO_CONNECTION = "Para emitir nota, ligue a conta do Asaas em Configurações, na parte Pix, boleto e nota.";

const fail = (error: string) => ({ ok: false, error }) satisfies SaveResult;

const code = z.string().trim().max(20);

const settingsSchema = z
  .object({
    serviceId: z.string().trim().max(40),
    serviceCode: z.string().trim().max(30),
    serviceName: z.string().trim().min(1).max(350),
    issRate: z.number().min(0).max(10),
    retainIss: z.boolean(),
    nbsCode: code,
    taxSituationCode: z.string().trim().max(10),
    taxClassificationCode: code,
    operationIndicatorCode: code,
    observations: z.string().trim().max(500),
  })
  .refine((data) => data.serviceId || data.serviceCode);

export async function saveNfseSettings(input: z.input<typeof settingsSchema>): Promise<SaveResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail(INVALID);
  const session = await getSession();
  if (!session) return fail(NO_SESSION);
  if (!(await isOwner(session))) return fail("Só quem criou a conta da empresa muda os dados da nota.");
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return fail(await readOnlyMessage());
  const refusal = await planRefusal("notas");
  if (refusal) return fail(refusal);

  const data = parsed.data;
  const { error } = await session.db.from("nfse_settings").upsert({
    company_id: session.account.companyId,
    service_id: data.serviceId,
    service_code: data.serviceCode,
    service_name: data.serviceName,
    iss_rate: data.issRate,
    retain_iss: data.retainIss,
    nbs_code: data.nbsCode,
    tax_situation_code: data.taxSituationCode,
    tax_classification_code: data.taxClassificationCode,
    operation_indicator_code: data.operationIndicatorCode,
    observations: data.observations,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(FAILED);

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

const emitSchema = z.object({
  chargeId: z.uuid(),
  description: z.string().trim().min(1).max(500),
  // Vazio quando o Asaas já sabe quem é: cobrança com boleto ou cliente cadastrado.
  document: z
    .string()
    .transform(cleanDocument)
    .refine((text) => text === "" || isValidDocument(text)),
  email: z.union([z.literal(""), z.email().max(120)]),
  postalCode: z
    .string()
    .transform((text) => text.replace(/\D/g, ""))
    .pipe(z.string().regex(/^(\d{8})?$/)),
  addressNumber: z.string().trim().max(10),
});

export async function emitChargeNote(input: z.input<typeof emitSchema>): Promise<SaveResult> {
  const parsed = emitSchema.safeParse(input);
  if (!parsed.success) return fail("Confira o CPF ou CNPJ, o e-mail e o CEP.");
  const session = await getSession();
  if (!session) return fail(NO_SESSION);
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return fail(await readOnlyMessage());
  const refusal = await planRefusal("notas");
  if (refusal) return fail(refusal);

  const conn = await getCompanyAsaas(session.account.companyId);
  const admin = await dataAdmin(session.account.companyId);
  if (!conn || !admin) return fail(NO_CONNECTION);
  const settings = await getSettings(session);
  if (!settings)
    return fail("Antes da primeira nota, preencha os dados em Configurações, na parte Pix, boleto e nota.");

  // Lida com a sessão da pessoa: o banco só devolve cobrança da própria empresa.
  const { chargeId, description, ...customer } = parsed.data;
  const charge = await session.db
    .from("charges")
    .select("person, value, asaas_payment_id, gateway_status")
    .eq("id", chargeId)
    .maybeSingle();
  if (charge.error || !charge.data) return fail("Não encontrei essa cobrança.");

  const { person, value, asaas_payment_id: payment, gateway_status: gateway } = charge.data;
  const { companyId } = session.account;
  const paymentId = payment && gateway !== "estornada" ? payment : undefined;

  const result = await (async () => {
    const known = paymentId ? null : await knownCustomer(admin, companyId, person);
    if (!paymentId && !customer.document && !known?.customerId) {
      return fail("Informe o CPF ou CNPJ de quem recebe a nota.");
    }
    const clientId = known?.clientId;
    return emitNote(
      conn,
      noteStore(admin, companyId),
      settings,
      {
        chargeId,
        description,
        person,
        value,
        paymentId,
        customerId: known?.customerId ?? undefined,
        onCustomerCreated: clientId ? (id) => linkCustomer(admin, companyId, clientId, id) : undefined,
        ...customer,
      },
      todayInBrazil(),
    );
  })().catch((error) => {
    console.error("nota fiscal: não consegui emitir", error instanceof Error ? error.message : error);
    return fail(FAILED);
  });

  revalidatePath(NFSE_PATH);
  revalidatePath("/dashboard/cobrancas");
  return result;
}

export async function refreshNotes(): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return fail(NO_SESSION);
  const conn = await getCompanyAsaas(session.account.companyId);
  if (!conn) return fail(NO_CONNECTION);
  try {
    await refreshPending(session, conn);
  } catch (error) {
    console.error("nota fiscal: não consegui atualizar", error instanceof Error ? error.message : error);
    return fail(FAILED);
  }
  revalidatePath(NFSE_PATH);
  return { ok: true };
}

export async function cancelChargeNote(noteId: string): Promise<SaveResult> {
  const parsed = z.uuid().safeParse(noteId);
  if (!parsed.success) return fail(INVALID);
  const session = await getSession();
  if (!session) return fail(NO_SESSION);
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return fail(await readOnlyMessage());

  const conn = await getCompanyAsaas(session.account.companyId);
  const admin = await dataAdmin(session.account.companyId);
  if (!conn || !admin) return fail(NO_CONNECTION);

  // O banco só mostra nota da própria empresa.
  const note = await session.db
    .from("nfse_notes")
    .select("asaas_invoice_id, status")
    .eq("id", parsed.data)
    .maybeSingle();
  const invoiceId = note.data?.asaas_invoice_id;
  if (!invoiceId || !note.data || !canCancelNote(note.data.status)) return fail("Essa nota não pode ser cancelada.");

  const result = await cancelNote(conn, noteStore(admin, session.account.companyId), {
    id: parsed.data,
    asaasInvoiceId: invoiceId,
  });
  revalidatePath(NFSE_PATH);
  revalidatePath("/dashboard/cobrancas");
  return result;
}
