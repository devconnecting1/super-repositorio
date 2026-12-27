import type { NextResponse } from "next/server";

import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, ADMIN_MAX_AGE } from "@/lib/admin";

export const ADMIN_COOKIE_OPTIONS = {
  path: "/",
  maxAge: ADMIN_MAX_AGE,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const;

/** Os dois cookies da visão: o que libera o acesso, assinado, e o que só avisa a tela. */
export function adminViewCookies(token: string) {
  return [
    [ADMIN_COOKIE, token, { ...ADMIN_COOKIE_OPTIONS, httpOnly: true }],
    [ADMIN_VIEW_COOKIE, "admin", ADMIN_COOKIE_OPTIONS],
  ] as const;
}

/** Liga a visão de administrador neste navegador. Só chamar depois de conferir quem está entrando. */
export function grantAdminView(response: NextResponse, token: string) {
  for (const cookie of adminViewCookies(token)) response.cookies.set(...cookie);
}
