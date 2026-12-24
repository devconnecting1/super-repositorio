import type { NextResponse } from "next/server";

import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, ADMIN_MAX_AGE } from "@/lib/admin";

/** Liga a visão de administrador neste navegador. Só chamar depois de conferir quem está entrando. */
export function grantAdminView(response: NextResponse, token: string) {
  const options = {
    path: "/",
    maxAge: ADMIN_MAX_AGE,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  } as const;
  response.cookies.set(ADMIN_COOKIE, token, { ...options, httpOnly: true });
  response.cookies.set(ADMIN_VIEW_COOKIE, "admin", options);
}
