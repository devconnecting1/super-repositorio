import { type NextRequest, NextResponse } from "next/server";

import { isClientPath, SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";

/** Bloqueia no servidor os módulos que não são do ramo de quem está usando. */
export function proxy(request: NextRequest) {
  if (isAdminToken(request.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();

  const segment = request.cookies.get(SEGMENT_COOKIE)?.value;
  const teamSize = request.cookies.get(TEAM_COOKIE)?.value;
  if (isClientPath(request.nextUrl.pathname, segment, teamSize)) return NextResponse.next();

  return NextResponse.redirect(new URL("/unauthorized", request.url));
}

export const config = {
  matcher: ["/dashboard/:path*", "/mail/:path*", "/chat/:path*"],
};
