import { cache } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { readProducts } from "@/data/products";
import { findSegment, SEGMENTS, type SegmentId } from "@/data/segments";
import type { Account } from "@/lib/account-context.client";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { messagesSchema } from "@/lib/messages";
import { namesSchema, ORIGIN_LIMITS, STAGE_LIMITS } from "@/lib/pipeline";
import { PRESENTATION_COOKIE, presentationAccount } from "@/lib/presentation";
import { hasAuthCookie, supabaseConfig } from "@/lib/supabase/config";
import { createClient, type SupabaseServer } from "@/lib/supabase/server";

import { dataProject, userClient } from "./client-project/data";

export interface Session {
  /** O projeto central: login, mensalidade, equipe e a ficha da empresa. */
  supabase: SupabaseServer;
  /** Onde moram os cadastros e arquivos da empresa: o projeto dela, quando pronto; senão, o central. */
  db: SupabaseServer;
  /** O endereço e a chave publicável que o navegador usa para enviar arquivos. */
  files: { url: string; key: string };
  account: Account;
}

/** O segmento que o administrador está apresentando, ou null. Só vale com o cookie assinado dele. */
export const getPresentation = cache(async (): Promise<SegmentId | null> => {
  const cookieStore = await cookies();
  const chosen = cookieStore.get(PRESENTATION_COOKIE)?.value;
  if (!chosen || !isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return null;
  return SEGMENTS.find((segment) => segment.id === chosen)?.id ?? null;
});

/** O login conferido no Supabase, sem ler nada da empresa. Sem cookie, não há chamada. */
const getLogin = cache(async () => {
  const cookieStore = await cookies();
  if (!hasAuthCookie(cookieStore.getAll())) return null;

  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  // Token de app de IA (tem client_id) não é uma pessoa no site: só vale no servidor MCP.
  return data?.claims && !data.claims.client_id ? { supabase, claims: data.claims } : null;
});

export async function isSignedIn() {
  return (await getLogin()) !== null;
}

/** Quem entrou e a empresa dele. null é ninguém conectado, ou o modo apresentação. */
export const getSession = cache(async (): Promise<Session | null> => {
  // Em apresentação nada da empresa é lido nem gravado: telas e gravações passam todas por aqui.
  if (await getPresentation()) return null;
  const login = await getLogin();
  if (!login) return null;
  const { supabase, claims } = login;

  const member = await supabase
    .from("company_members")
    // Todas as colunas: se o banco ainda não tiver uma nova, o painel continua abrindo.
    .select("company_id, role, companies(*)")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (member.error) throw new Error(member.error.message);
  if (!member.data?.companies) return null;

  const { companies: company, company_id: companyId, role } = member.data;
  const email = typeof claims.email === "string" ? claims.email : "";
  const name: unknown = claims.user_metadata?.name;
  const project = await dataProject(companyId);
  const config = supabaseConfig();
  if (!config) return null;

  return {
    supabase,
    db: project ? userClient(project, { sub: claims.sub, email }) : supabase,
    files: project ? { url: project.url, key: project.publishableKey } : config,
    account: {
      userId: claims.sub,
      email,
      name: typeof name === "string" && name.trim() ? name.trim() : email.split("@")[0],
      companyId,
      company: company.name,
      segment: findSegment(company.segment as SegmentId).id,
      teamSize: company.team_size,
      products: readProducts(company.products),
      hiddenModules: company.hidden_modules ?? [],
      // Sem a coluna, ou com algo fora do formato, valem as do segmento.
      readyMessages: messagesSchema.safeParse(company.ready_messages).data ?? null,
      stages: namesSchema(STAGE_LIMITS).safeParse(company.stages).data ?? null,
      origins: namesSchema(ORIGIN_LIMITS).safeParse(company.origins).data ?? null,
      role: role === "owner" ? "owner" : "member",
    },
  };
});

export async function getAccount() {
  const presenting = await getPresentation();
  if (presenting) return (await isSignedIn()) ? presentationAccount(presenting) : null;
  const session = await getSession();
  return session?.account ?? null;
}

/** Para as telas do painel: sem conta, vai para o login. O src/proxy.ts já barra antes; aqui é a segunda trava. */
export async function requireAccount() {
  const account = await getAccount();
  if (!account) redirect(LOGIN_PATH);
  return account;
}
