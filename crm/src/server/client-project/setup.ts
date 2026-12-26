// O que falta depois de o projeto do cliente subir: banco, chaves, a chave que assina os crachás, a cópia do que
// a empresa já tinha no central (linhas e arquivos) e a conferência. Cada passo pode repetir sem estragar nada.
import type { SupabaseClient } from "@supabase/supabase-js";

import { CLIENT_ONLY_SQL, copySql, DATA_TABLES, newSigningKey, pickApiKeys } from "@/lib/client-project";
import { open, seal } from "@/lib/cofre";
import { FILES_BUCKET } from "@/lib/files";
import { PHOTOS_BUCKET } from "@/lib/photos";
import type { SupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";

import type { ManagementApi } from "./../provision/management";
import { projectUrl, serviceClient } from "./data";
import { mirrorTo } from "./mirror";

type Stored = Pick<
  Database["public"]["Tables"]["client_projects"]["Row"],
  "publishable_key" | "secret_key" | "signing_key" | "signing_key_id"
>;

export interface Setup {
  central: SupabaseAdmin;
  api: ManagementApi;
  companyId: string;
  ref: string;
  save: (change: Database["public"]["Tables"]["client_projects"]["Update"]) => Promise<void>;
}

const PAGE = 500;

async function keys({ api, companyId, ref, save }: Setup, stored: Stored) {
  if (stored.publishable_key && stored.secret_key) {
    const secret = open(stored.secret_key, companyId, "chave-secreta");
    if (!secret) throw new Error("Não consegui abrir a chave do projeto: confira a SIGRA_COFRE_KEY.");
    return secret;
  }
  const found = pickApiKeys(await api.apiKeys(ref));
  if (!found) throw new Error("O projeto ainda não entregou as chaves.");
  await save({
    status: "configurando",
    publishable_key: found.publishable,
    secret_key: seal(found.secret, companyId, "chave-secreta"),
  });
  return found.secret;
}

/** Devolve false enquanto o Supabase não deixa ativar a chave (ele segura uns 5 minutos). */
async function signingKey({ api, companyId, ref, save }: Setup, stored: Stored) {
  let id = stored.signing_key_id;
  if (!stored.signing_key || !id) {
    const key = newSigningKey();
    const created = await api.createSigningKey(ref, key);
    id = created.id;
    await save({
      status: "configurando",
      signing_key: seal(JSON.stringify(key), companyId, "chave-crachas"),
      signing_key_id: id,
    });
  }
  const current = (await api.signingKeys(ref)).keys.find((item) => item.id === id);
  if (current?.status === "in_use") return true;
  try {
    await api.activateSigningKey(ref, id);
  } catch (error) {
    console.error("projeto do cliente: a chave ainda não ativou", error instanceof Error ? error.message : error);
  }
  return false;
}

async function copyRows({ central, api, companyId, ref }: Setup) {
  const from = central as unknown as SupabaseClient;
  for (const { table, key } of DATA_TABLES) {
    for (let start = 0; ; start += PAGE) {
      const page = await from
        .from(table)
        .select("*")
        .eq("company_id", companyId)
        .order(key)
        .range(start, start + PAGE - 1);
      if (page.error) throw new Error(`${table}: ${page.error.message}`);
      if (page.data.length > 0) await api.query(ref, copySql(table, page.data));
      if (page.data.length < PAGE) break;
    }
  }
}

/** Arquivos e fotos: a pasta da empresa, com as subpastas. */
async function copyFolder(central: SupabaseAdmin, target: SupabaseAdmin, bucket: string, folder: string) {
  for (let offset = 0; ; offset += PAGE) {
    const listed = await central.storage.from(bucket).list(folder, { limit: PAGE, offset });
    if (listed.error) throw new Error(`${bucket}: ${listed.error.message}`);
    for (const item of listed.data) {
      const path = `${folder}/${item.name}`;
      // Pasta vem sem id; arquivo, com.
      if (!item.id) {
        await copyFolder(central, target, bucket, path);
        continue;
      }
      const file = await central.storage.from(bucket).download(path);
      if (file.error) throw new Error(`${bucket}: ${file.error.message}`);
      const contentType = typeof item.metadata?.mimetype === "string" ? item.metadata.mimetype : undefined;
      const sent = await target.storage.from(bucket).upload(path, file.data, { upsert: true, contentType });
      if (sent.error) throw new Error(`${bucket}: ${sent.error.message}`);
    }
    if (listed.data.length < PAGE) return;
  }
}

async function count(client: SupabaseAdmin, table: string, companyId: string) {
  const found = await (client as unknown as SupabaseClient)
    .from(table)
    .select("company_id", { count: "exact", head: true })
    .eq("company_id", companyId);
  if (found.error) throw new Error(`${table}: ${found.error.message}`);
  return found.count ?? 0;
}

/** Devolve true quando o projeto ficou pronto para uso; false para tentar de novo mais tarde. */
export async function finishProject(setup: Setup) {
  const { central, api, companyId, ref, save } = setup;
  await api.query(ref, CLIENT_ONLY_SQL);
  await api.authConfig(ref, { disable_signup: true });

  const stored = await central
    .from("client_projects")
    .select("publishable_key, secret_key, signing_key, signing_key_id")
    .eq("company_id", companyId)
    .single();
  if (stored.error) throw new Error(stored.error.message);

  const secret = await keys(setup, stored.data);
  if (!(await signingKey(setup, stored.data))) return false;

  const target = serviceClient(projectUrl(ref), secret);
  await mirrorTo(central, target, companyId);
  await copyRows(setup);
  for (const bucket of [FILES_BUCKET, PHOTOS_BUCKET]) await copyFolder(central, target, bucket, companyId);
  for (const { table } of DATA_TABLES) {
    const [there, here] = await Promise.all([count(target, table, companyId), count(central, table, companyId)]);
    if (there < here) throw new Error(`A cópia de ${table} ficou incompleta (${there} de ${here}).`);
  }

  await save({ status: "pronto", copied_at: new Date().toISOString() });
  // O que foi gravado no central durante a cópia vai agora; o que já está lá não muda.
  await copyRows(setup);
  return true;
}
