import { type NextRequest, NextResponse } from "next/server";

import { isClientPath, SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { updateSession } from "@/lib/supabase/proxy";

/** Renova a sessão e bloqueia no servidor os módulos que não são do ramo de quem está usando. */
export async function proxy(request: NextRequest) {
  const response = await updateSession(request);
  if (isAdminToken(request.cookies.get(ADMIN_COOKIE)?.value)) return response;

  const segment = request.cookies.get(SEGMENT_COOKIE)?.value;
  const teamSize = request.cookies.get(TEAM_COOKIE)?.value;
  if (isClientPath(request.nextUrl.pathname, segment, teamSize)) return response;

  const redirect = NextResponse.redirect(new URL("/unauthorized", request.url));
  // Se a sessão acabou de ser renovada, os cookies novos seguem junto.
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/dashboard/:path*", "/mail/:path*", "/chat/:path*", "/boas-vindas"],
};
