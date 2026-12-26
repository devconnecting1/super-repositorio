// Espelha no projeto do cliente o que o central manda. Chamado depois de cada mudança em empresa, equipe, plano,
// fatura ou IA.
import type { SupabaseClient } from "@supabase/supabase-js";

import { MIRRORED } from "@/lib/client-project";
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";

import { dataProject, serviceClient } from "./data";

type Row = Record<string, unknown>;

function check<T extends { error: { message: string } | null }>(result: T) {
  if (result.error) throw new Error(result.error.message);
  return result;
}

/** Cria lá as contas que faltam, com o mesmo identificador daqui. */
async function mirrorAccounts(target: SupabaseAdmin, members: Row[]) {
  for (const member of members) {
    const id = String(member.user_id);
    const found = await target.auth.admin.getUserById(id);
    if (found.data.user) continue;
    const email = typeof member.email === "string" && member.email ? member.email : `${id}@espelho.invalid`;
    check(await target.auth.admin.createUser({ id, email, email_confirm: true }));
  }
}

export async function mirrorTo(central: SupabaseAdmin, target: SupabaseAdmin, companyId: string) {
  const from = central as unknown as SupabaseClient;
  const to = target as unknown as SupabaseClient;

  for (const { table, owner, key } of MIRRORED) {
    const source = check(await from.from(table).select("*").eq(owner, companyId));
    const rows = (source.data ?? []) as Row[];

    if (table === "company_members") {
      await mirrorAccounts(target, rows);
      // Quem saiu da equipe: os cadastros dele passam para o dono e a cópia da conta é apagada.
      const current = new Set(rows.map((row) => row.user_id));
      const there = check(await to.from(table).select("user_id").eq(owner, companyId));
      const gone = ((there.data ?? []) as Row[]).map((row) => String(row.user_id)).filter((id) => !current.has(id));
      const heir = rows.find((row) => row.role === "owner")?.user_id ?? null;
      for (const id of gone) {
        check(await to.from("clients").update({ responsible_id: heir }).eq("responsible_id", id));
        check(await target.auth.admin.deleteUser(id));
      }
    }

    if (rows.length > 0) check(await to.from(table).upsert(rows));
    if (key && table !== "company_members") {
      const removal = to.from(table).delete().eq(owner, companyId);
      const kept = rows.map((row) => String(row[key]));
      check(await (kept.length > 0 ? removal.not(key, "in", `(${kept.join(",")})`) : removal));
    }
  }
}

/** Não derruba a ação da pessoa: o que falhar fica no registro e a próxima mudança tenta de novo. */
export async function mirrorCompany(companyId: string) {
  try {
    const project = await dataProject(companyId);
    const central = createAdminClient();
    if (project && central) await mirrorTo(central, serviceClient(project.url, project.secretKey), companyId);
  } catch (error) {
    console.error("projeto do cliente: não consegui espelhar", error instanceof Error ? error.message : error);
  }
}
