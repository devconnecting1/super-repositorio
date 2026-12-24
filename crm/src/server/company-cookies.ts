import { cookies } from "next/headers";

import { ADMIN_VIEW_COOKIE, SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE } from "@/lib/admin";

/** O src/proxy.ts decide pelos cookies quais módulos liberar. */
export async function setCompanyCookies(segment: string, teamSize: string | null) {
  const cookieStore = await cookies();
  const options = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const };
  cookieStore.set(SEGMENT_COOKIE, segment, options);
  if (teamSize) cookieStore.set(TEAM_COOKIE, teamSize, options);
  else cookieStore.delete(TEAM_COOKIE);
}

export async function clearCompanyCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(SEGMENT_COOKIE);
  cookieStore.delete(TEAM_COOKIE);
}

/** A visão de administrador é de quem digitou o código: não passa para quem entrar ou sair depois neste navegador. */
export async function clearAdminView() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
  cookieStore.delete(ADMIN_VIEW_COOKIE);
}
