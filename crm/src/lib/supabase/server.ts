import { cookies } from "next/headers";

import { createServerClient } from "@supabase/ssr";

import { watchedFetch } from "@/server/errors/watch";

import { SHORT_SESSION_COOKIE, sessionOptions, supabaseConfig } from "./config";
import type { Database } from "./database.types";

/** Cliente do Supabase para este pedido. Devolve null quando o banco não está configurado. */
export async function createClient({ shortSession }: { shortSession?: boolean } = {}) {
  const config = supabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  const short = shortSession ?? cookieStore.has(SHORT_SESSION_COOKIE);

  return createServerClient<Database>(config.url, config.key, {
    global: { fetch: watchedFetch },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, sessionOptions(options, value, short));
          }
        } catch {
          // Em um Server Component não dá para gravar cookies; o src/proxy.ts renova a sessão.
        }
      },
    },
  });
}

export type SupabaseServer = NonNullable<Awaited<ReturnType<typeof createClient>>>;
