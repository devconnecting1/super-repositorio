// Exclusão definitiva: o que precisa sair antes e depois de apagar a conta no banco.

import type { Account } from "@/lib/account-context.client";
import { FILES_BUCKET } from "@/lib/files";
import { PHOTOS_BUCKET } from "@/lib/photos";
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { billingConfig } from "./billing/config";
import { closeBilling } from "./billing/subscriptions";
import { dataAdmin } from "./client-project/data";
import { mirrorCompany } from "./client-project/mirror";
import { getCompanyStripe, removeWebhooks } from "./cobranca/conta";
import { type RevocableConnection, revokeIfUnused } from "./google/connections";
import { managementApi } from "./provision/management";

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

/** Ninguém é cobrado depois de apagar a conta: se não der para encerrar a assinatura, nada é apagado. */
async function endBilling(admin: SupabaseAdmin, companyId: string) {
  const row = await admin
    .from("subscriptions")
    .select("stripe_customer_id, stripe_subscription_id")
    .eq("company_id", companyId)
    .maybeSingle();
  if (row.error) throw new Error(row.error.message);
  const refuse = () =>
    new DeletionRefused("Não consegui encerrar a assinatura, então nada foi apagado. Fale pelo WhatsApp.");
  const config = billingConfig();
  if (!config) {
    if (row.data?.stripe_subscription_id) throw refuse();
    return;
  }
  const customerId = row.data?.stripe_customer_id;
  if (!customerId) return;

  try {
    await closeBilling(config, customerId);
  } catch (error) {
    reportWarning("exclusão: não consegui encerrar a assinatura", error);
    throw refuse();
  }
}

/** O projeto do Supabase só desta empresa, se algum foi criado. */
async function ownProject(admin: SupabaseAdmin, companyId: string) {
  const found = await admin.from("client_projects").select("project_ref").eq("company_id", companyId).maybeSingle();
  // Antes da migração a tabela não existe: não há projeto.
  if (found.error && !["42P01", "PGRST205"].includes(found.error.code)) throw new Error(found.error.message);
  return found.data?.project_ref ?? null;
}

/** O projeto é apagado inteiro: cadastros, arquivos e a cobrança do Supabase por ele. */
async function eraseProject(admin: SupabaseAdmin, companyId: string, ref: string) {
  const refuse = () =>
    new DeletionRefused("Não consegui apagar os seus dados, então a conta continua. Fale pelo WhatsApp.");
  const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
  if (!token) throw refuse();
  try {
    await managementApi(token).remove(ref);
  } catch (error) {
    console.error("exclusão: não consegui apagar o projeto", error instanceof Error ? error.message : error);
    throw refuse();
  }
  // Se o resto falhar, a conta não fica apontando para um projeto que não existe mais.
  await admin
    .from("client_projects")
    .update({ status: "erro", copied_at: null, project_ref: null, detail: "Projeto apagado a pedido do dono." })
    .eq("company_id", companyId);
}

/**
 * Apaga a conta de quem pediu. O dono leva a empresa inteira (cadastros, arquivos e o acesso da equipe);
 * quem foi convidado apaga só o próprio acesso, e as pessoas que ele atendia passam para o dono.
 */
export async function eraseAccount(admin: SupabaseAdmin, { userId, companyId, role }: Account) {
  const owner = role === "owner";
  // Lido antes: apagar a empresa no central leva esta linha junto.
  const project = owner ? await ownProject(admin, companyId) : null;
  const data = (await dataAdmin(companyId)) ?? admin;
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
  const stripe = owner ? await getCompanyStripe(companyId, data).catch(() => null) : null;
  if (project) await eraseProject(admin, companyId, project);

  // Uma transação só: ou apaga tudo, ou nada muda (ver a migração *_excluir_conta.sql).
  const erased = await admin.rpc("delete_account", { target: userId });
  if (erased.error) throw new Error(erased.error.message);
  if (!owner) await mirrorCompany(companyId);

  // Fora do banco. A conta já foi apagada: uma falha aqui fica só no registro do servidor.
  try {
    for (const row of (google.data ?? []) as RevocableConnection[]) await revokeIfUnused(admin, row);
    if (stripe) await removeWebhooks(stripe.client, companyId);
  } catch (error) {
    reportWarning("exclusão: sobrou um acesso externo", error);
  }
}
