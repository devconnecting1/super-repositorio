import { type NextRequest, NextResponse } from "next/server";

import { isClientPath, SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { isAdminScreen } from "@/lib/admin-menu";
import { LOGIN_PATH, RETURN_PARAM } from "@/lib/auth-paths";
import { PRESENTATION_COOKIE } from "@/lib/presentation";
import { updateSession } from "@/lib/supabase/proxy";
import { rememberDevice } from "@/server/remember-device";

/** Deixa o painel só para quem entrou e bloqueia no servidor os módulos que não são do segmento. */
export async function proxy(request: NextRequest) {
  const { response, signedIn, login } = await updateSession(request);
  const { pathname, searchParams } = request.nextUrl;

  // Anota o navegador e o IP para a lista de aparelhos conectados, antes de qualquer redirecionamento.
  if (login) await rememberDevice(request, response, login);

  // O código de administrador vale sem conta; aqui a passagem só renova a sessão de quem entrou.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return response;

  if (!signedIn) {
    // Uma gravação com a sessão vencida segue: ela mesma responde pedindo para entrar de novo.
    if (request.method === "POST" && request.headers.has("next-action")) return response;
    const query = new URLSearchParams(searchParams);
    query.delete("_rsc");
    const login = new URL(LOGIN_PATH, request.url);
    login.searchParams.set(RETURN_PARAM, query.size > 0 ? `${pathname}?${query}` : pathname);
    return redirectTo(login, response);
  }

  // As telas do administrador conferem o cookie nelas mesmas, e a do código tem que abrir antes dele.
  if (isAdminScreen(pathname)) return response;

  // Autorizar um app de IA vale para qualquer segmento.
  if (pathname.startsWith("/oauth/")) return response;

  const admin = isAdminToken(request.cookies.get(ADMIN_COOKIE)?.value);
  // Na apresentação valem as regras do cliente, com o segmento apresentado.
  const presented = admin ? request.cookies.get(PRESENTATION_COOKIE)?.value : undefined;
  // As boas-vindas servem para todos os segmentos: é nelas que o segmento é escolhido.
  if (pathname === "/boas-vindas" || (admin && !presented)) return response;

  const segment = presented ?? request.cookies.get(SEGMENT_COOKIE)?.value;
  const teamSize = presented ? undefined : request.cookies.get(TEAM_COOKIE)?.value;
  if (isClientPath(pathname, segment, teamSize)) return response;

  return redirectTo(new URL("/unauthorized", request.url), response);
}

/** Se a sessão acabou de ser renovada, os cookies novos seguem junto com o redirecionamento. */
function redirectTo(url: URL, response: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/dashboard/:path*", "/mail/:path*", "/chat/:path*", "/boas-vindas", "/admin/:path*", "/oauth/:path*"],
};
