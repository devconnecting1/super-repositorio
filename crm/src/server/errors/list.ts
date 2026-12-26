// A lista de erros. Só a visão de administrador chama: lê com a chave secreta.

import { createAdminClient } from "@/lib/supabase/admin";
import type { ErrorRow } from "@/lib/supabase/database.types";

/** "sem-chave": falta a chave secreta no site. "sem-tabela": a migração ainda não chegou ao banco. */
export async function listErrors(): Promise<ErrorRow[] | "sem-chave" | "sem-tabela"> {
  const admin = createAdminClient();
  if (!admin) return "sem-chave";

  const errors = await admin
    .from("app_errors")
    .select("*")
    .order("resolved_at", { ascending: false, nullsFirst: true })
    .order("last_seen", { ascending: false })
    .limit(200);
  if (errors.error) {
    if (errors.error.code === "PGRST205" || errors.error.code === "42P01") return "sem-tabela";
    throw new Error(errors.error.message);
  }
  return errors.data ?? [];
}
