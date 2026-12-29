import { cookies } from "next/headers";

import { ADMIN_VIEW_COOKIE, SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, ADMIN_RETURN_COOKIE, adminReturnMark, adminTokenFromReturn } from "@/lib/admin";

import { ADMIN_COOKIE_OPTIONS, adminViewCookies } from "./admin-view";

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

/**
 * Para quem apaga a conta como administrador: este navegador guarda uma marca assinada, e criar de novo
 * a conta com o mesmo e-mail devolve a visão. Chamar antes de clearAdminView.
 */
export async function keepAdminForNewAccount(email: string) {
  const cookieStore = await cookies();
  const mark = adminReturnMark(cookieStore.get(ADMIN_COOKIE)?.value, email);
  if (mark) cookieStore.set(ADMIN_RETURN_COOKIE, mark, { ...ADMIN_COOKIE_OPTIONS, httpOnly: true });
}

/** Devolve a visão a quem recriou a conta. Chamar depois de clearAdminView, só com a sessão já aberta. */
export async function restoreAdminView(email: string | undefined) {
  if (!email) return;
  const cookieStore = await cookies();
  const token = adminTokenFromReturn(cookieStore.get(ADMIN_RETURN_COOKIE)?.value, email);
  if (!token) return;
  for (const cookie of adminViewCookies(token)) cookieStore.set(...cookie);
  cookieStore.delete(ADMIN_RETURN_COOKIE);
}
