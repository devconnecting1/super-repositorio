// Exclusão definitiva: o que precisa sair antes e depois de apagar a conta no banco.
import type { Account } from "@/lib/account-context.client";
import { todayInBrazil } from "@/lib/brazil-date";
import { FILES_BUCKET } from "@/lib/files";
import { PHOTOS_BUCKET } from "@/lib/photos";
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import {
  AsaasError,
  deactivateSubscription,
  deletePayment,
  deleteSubscription,
  getSubscription,
  listPayments,
  listSubscriptions,
} from "./billing/asaas";
import { type BillingConfig, billingConfig } from "./billing/config";
import { deleteWebhooksFor } from "./cobranca/asaas";
import { getCompanyAsaas, webhookUrl } from "./cobranca/conta";
import { type RevocableConnection, revokeIfUnused } from "./google/connections";

/** Um motivo para mostrar na tela. Nada da conta foi apagado no banco. */
export class DeletionRefused extends Error {}

const PAGE = 1000;

/** Apaga todos os arquivos de uma pasta do Storage, incluindo as subpastas. */
async function emptyFolder(admin: SupabaseAdmin, bucket: string, folder: string) {
  const storage = admin.storage.from(bucket);
  for (;;) {
    const { data, error } = await storage.list(folder, { limit: PAGE });
    if (error) throw new Error(`${bucket}: ${error.message}`);
    // Pasta vem sem id; arquivo, com.
    for (const sub of data.filter((item) => !item.id)) await emptyFolder(admin, bucket, `${folder}/${sub.name}`);
    const files = data.filter((item) => item.id).map((item) => `${folder}/${item.name}`);
    if (files.length > 0) {
      const removed = await storage.remove(files);
      if (removed.error || removed.data.length === 0) throw new Error(`${bucket}: não consegui apagar os arquivos`);
    }
    if (data.length < PAGE) return;
  }
}

/**
 * Encerra uma assinatura. Sem atraso, ela é removida e leva junto a fatura ainda por vencer. Com fatura
 * vencida, só para de gerar novas: a dívida continua registrada no Asaas.
 */
async function closeSubscription(config: BillingConfig, subscriptionId: string) {
  try {
    if ((await getSubscription(config, subscriptionId)).deleted) return;
  } catch (error) {
    if (error instanceof AsaasError && error.status === 404) return;
    throw error;
  }

  const today = todayInBrazil();
  const payments = (await listPayments(config, subscriptionId)).filter((payment) => !payment.deleted);
  const late = payments.some(
    (payment) => payment.status === "OVERDUE" || (payment.status === "PENDING" && payment.dueDate < today),
  );
  if (!late) {
    await deleteSubscription(config, subscriptionId);
    return;
  }

  await deactivateSubscription(config, subscriptionId);
  for (const payment of payments) {
    if (payment.status === "PENDING" && payment.dueDate >= today) await deletePayment(config, payment.id);
  }
}

/** Ninguém é cobrado depois de apagar a conta: se não der para encerrar a assinatura, nada é apagado. */
async function endBilling(admin: SupabaseAdmin, companyId: string) {
  const row = await admin
    .from("subscriptions")
    .select("asaas_subscription_id")
    .eq("company_id", companyId)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  const stored = row.data?.asaas_subscription_id;
  const config = billingConfig();
  const refuse = () =>
    new DeletionRefused("Não consegui encerrar a assinatura, então nada foi apagado. Fale pelo WhatsApp.");
  if (!config) {
    if (stored) throw refuse();
    return;
  }

  try {
    const ids = new Set((await listSubscriptions(config, companyId)).map((subscription) => subscription.id));
    if (stored) ids.add(stored);
    for (const id of ids) await closeSubscription(config, id);
  } catch (error) {
    console.error("exclusão: não consegui encerrar a assinatura", error instanceof Error ? error.message : error);
    // Quem nunca chegou a assinar não fica preso se o Asaas estiver fora do ar.
    if (row.data) throw refuse();
  }
}

/**
 * Apaga a conta de quem pediu. O dono leva a empresa inteira (cadastros, arquivos e o acesso da equipe);
 * quem foi convidado apaga só o próprio acesso, e as pessoas que ele atendia passam para o dono.
 */
export async function eraseAccount(admin: SupabaseAdmin, { userId, companyId, role }: Account) {
  const owner = role === "owner";
  if (owner) {
    await endBilling(admin, companyId);
    await emptyFolder(admin, FILES_BUCKET, companyId);
    await emptyFolder(admin, PHOTOS_BUCKET, companyId);
  }

  // Lidos antes: depois de apagar no banco estas linhas não existem mais.
  const google = await admin
    .from("google_connections")
    .select("user_id, service, google_sub, refresh_token_cipher")
    .eq(owner ? "company_id" : "user_id", owner ? companyId : userId);
  const asaas = owner ? await getCompanyAsaas(companyId, admin).catch(() => null) : null;

  // Uma transação só: ou apaga tudo, ou nada muda (ver a migração *_excluir_conta.sql).
  const erased = await admin.rpc("delete_account", { target: userId });
  if (erased.error) throw new Error(erased.error.message);

  // Fora do banco. A conta já foi apagada: uma falha aqui fica só no registro do servidor.
  try {
    for (const row of (google.data ?? []) as RevocableConnection[]) await revokeIfUnused(admin, row);
    if (asaas) await deleteWebhooksFor(asaas, webhookUrl(companyId));
  } catch (error) {
    console.error("exclusão: sobrou um acesso externo", error instanceof Error ? error.message : error);
  }
}
