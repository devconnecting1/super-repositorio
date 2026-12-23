import { cookies } from "next/headers";

import { SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";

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
