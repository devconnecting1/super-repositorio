// Leitura da equipe e dos convites.
import { createAdminClient } from "@/lib/supabase/admin";
import { type Invite, memberName, type Role, SAMPLE_TEAM, type TeamMember } from "@/lib/team";

import { getPresentation, getSession } from "./session";
import { createHash } from "node:crypto";

export const inviteHash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Quem é da empresa, o dono primeiro. Vazia sem conta; na apresentação, a equipe de exemplo. */
export async function listTeam(): Promise<TeamMember[]> {
  if (await getPresentation()) return SAMPLE_TEAM;
  const session = await getSession();
  if (!session) return [];

  const { data, error } = await session.supabase
    .from("company_members")
    .select("user_id, role, name, email")
    .order("created_at");
  // Antes da migração da equipe estas colunas não existem: as telas seguem como de uma pessoa só.
  if (error) return [];

  return data
    .map((row) => ({
      id: row.user_id,
      name: memberName(row.name, row.email),
      email: row.email,
      role: (row.role === "owner" ? "owner" : "member") as Role,
    }))
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner"));
}

/** Convites que ainda valem. O banco só devolve para o dono. */
export async function listInvites(): Promise<Invite[]> {
  const session = await getSession();
  if (!session) return [];

  const { data, error } = await session.supabase
    .from("invites")
    .select("id, name, expires_at")
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) return [];
  return data.map((row) => ({ id: row.id, name: row.name, expiresAt: row.expires_at }));
}

export type InviteInfo =
  | { state: "valid"; name: string; company: string }
  | { state: "invalid" }
  /** Sem a chave secreta não dá para conferir antes: o banco confere no cadastro. */
  | { state: "unknown" };

/** O que a tela do convite mostra a quem ainda não tem conta. */
export async function getInvite(token: string): Promise<InviteInfo> {
  const admin = createAdminClient();
  if (!admin) return { state: "unknown" };

  const { data, error } = await admin
    .from("invites")
    .select("name, companies(name)")
    .eq("token_hash", inviteHash(token))
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) return { state: "unknown" };
  const company = data?.companies as { name: string } | null | undefined;
  return data && company ? { state: "valid", name: data.name, company: company.name } : { state: "invalid" };
}
