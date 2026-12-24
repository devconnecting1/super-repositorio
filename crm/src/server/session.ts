import { cache } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { findSegment, type SegmentId } from "@/data/segments";
import type { Account } from "@/lib/account-context.client";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { hasAuthCookie } from "@/lib/supabase/config";
import { createClient, type SupabaseServer } from "@/lib/supabase/server";

export interface Session {
  supabase: SupabaseServer;
  account: Account;
}

/** Quem entrou e a empresa dele. null é ninguém conectado: sem cookie, não há chamada ao Supabase. */
export const getSession = cache(async (): Promise<Session | null> => {
  const cookieStore = await cookies();
  if (!hasAuthCookie(cookieStore.getAll())) return null;

  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const member = await supabase
    .from("company_members")
    .select("company_id, companies(name, segment, team_size)")
    .eq("user_id", claims.sub)
    .maybeSingle();
  if (member.error) throw new Error(member.error.message);
  if (!member.data?.companies) return null;

  const { companies: company, company_id: companyId } = member.data;
  const email = typeof claims.email === "string" ? claims.email : "";
  const name: unknown = claims.user_metadata?.name;

  return {
    supabase,
    account: {
      userId: claims.sub,
      email,
      name: typeof name === "string" && name.trim() ? name.trim() : email.split("@")[0],
      companyId,
      company: company.name,
      segment: findSegment(company.segment as SegmentId).id,
      teamSize: company.team_size,
    },
  };
});

export async function getAccount() {
  const session = await getSession();
  return session?.account ?? null;
}

/** Para as telas do painel: sem conta, vai para o login. O src/proxy.ts já barra antes; aqui é a segunda trava. */
export async function requireAccount() {
  const account = await getAccount();
  if (!account) redirect(LOGIN_PATH);
  return account;
}
