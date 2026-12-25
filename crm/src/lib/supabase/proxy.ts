import { type NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { hasAuthCookie, SHORT_SESSION_COOKIE, sessionOptions, supabaseConfig } from "./config";

/**
 * Renova a sessão antes da página e diz se há alguém conectado.
 * Quem não entrou não gera nenhuma chamada ao Supabase.
 */
export async function updateSession(request: NextRequest): Promise<{ response: NextResponse; signedIn: boolean }> {
  let response = NextResponse.next({ request });
  const config = supabaseConfig();
  if (!config || !hasAuthCookie(request.cookies.getAll())) return { response, signedIn: false };

  const short = request.cookies.has(SHORT_SESSION_COOKIE);
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, sessionOptions(options, value, short));
        }
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Não colocar código entre a criação do cliente e esta chamada: é ela que renova a sessão.
  const { data } = await supabase.auth.getClaims();
  // Token de app de IA (tem client_id) não entra no site.
  return { response, signedIn: Boolean(data?.claims && !data.claims.client_id) };
}
