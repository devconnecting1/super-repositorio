// Onde moram os dados de cada empresa. Sem projeto pronto, no central, como sempre. Com projeto pronto e os dados
// copiados, no projeto dela: login, cobrança da mensalidade e equipe continuam no central.
import { cache } from "react";

import { createClient } from "@supabase/supabase-js";

import { type Claims, type SigningKey, signToken } from "@/lib/client-project";
import { open } from "@/lib/cofre";
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseServer } from "@/lib/supabase/server";
import { watchedFetch } from "@/server/errors/watch";

export interface DataProject {
  url: string;
  publishableKey: string;
  secretKey: string;
  signingKey: SigningKey;
}

export const projectUrl = (ref: string) => `https://${ref}.supabase.co`;

// Banco ainda sem a tabela ou as colunas (antes da migração): os dados estão no central.
const BEFORE_MIGRATION = ["42P01", "42703", "PGRST204", "PGRST205"];

export const dataProject = cache(async (companyId: string): Promise<DataProject | null> => {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data, error } = await admin
    .from("client_projects")
    .select("status, project_ref, publishable_key, secret_key, signing_key, copied_at")
    .eq("company_id", companyId)
    .maybeSingle();
  if (error && BEFORE_MIGRATION.includes(error.code)) return null;
  // Qualquer outra falha para tudo: cair no central mostraria dado velho e gravaria no lugar errado.
  if (error) throw new Error(`projeto do cliente: ${error.message}`);
  if (data?.status !== "pronto" || !data.copied_at) return null;

  const secretKey = data.secret_key && open(data.secret_key, companyId, "chave-secreta");
  const signingKey = data.signing_key && open(data.signing_key, companyId, "chave-crachas");
  if (!data.project_ref || !data.publishable_key || !secretKey || !signingKey) {
    throw new Error("projeto do cliente sem as chaves: confira a SIGRA_COFRE_KEY");
  }
  return {
    url: projectUrl(data.project_ref),
    publishableKey: data.publishable_key,
    secretKey,
    signingKey: JSON.parse(signingKey) as SigningKey,
  };
});

/** Para pedidos de uma pessoa: as regras do banco do cliente valem para ela. */
export function userClient(project: DataProject, claims: Claims) {
  return createClient<Database>(project.url, project.publishableKey, {
    accessToken: async () => signToken(project.signingKey, claims),
    global: { fetch: watchedFetch },
  }) as unknown as SupabaseServer;
}

/** Com a chave secreta do projeto do cliente, que passa por cima do RLS. */
export function serviceClient(url: string, secretKey: string): SupabaseAdmin {
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: watchedFetch },
  });
}

/** O acesso com chave secreta aos dados desta empresa, onde quer que eles estejam. */
export async function dataAdmin(companyId: string): Promise<SupabaseAdmin | null> {
  const project = await dataProject(companyId);
  return project ? serviceClient(project.url, project.secretKey) : createAdminClient();
}
