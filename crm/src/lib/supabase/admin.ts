import { createClient } from "@supabase/supabase-js";

import { watchedFetch } from "@/server/errors/watch";

import type { Database } from "./database.types";

/**
 * Cliente com a chave secreta, que passa por cima do RLS. Só o servidor usa: para gravar a mensalidade
 * (assinatura e webhook) e na visão de administrador. Nunca importar em componente de cliente.
 */
export function createAdminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: watchedFetch },
  });
}

export type SupabaseAdmin = NonNullable<ReturnType<typeof createAdminClient>>;
