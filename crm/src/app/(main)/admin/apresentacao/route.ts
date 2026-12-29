import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { PUBLIC_SEGMENTS } from "@/data/segments";
import { isClientPath } from "@/lib/access";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { PRESENTATION_COOKIE } from "@/lib/presentation";
import { isSignedIn } from "@/server/session";

const TWELVE_HOURS = 60 * 60 * 12;

function goTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { location } });
}

/** Começa a apresentação, ou troca o segmento apresentado. Só o administrador com conta. */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return goTo("/admin");
  if (!(await isSignedIn())) return goTo(LOGIN_PATH);

  const form = await request.formData();
  const segment = PUBLIC_SEGMENTS.find((item) => item.id === form.get("segmento"));
  if (!segment) return goTo("/admin");

  // Volta para a tela em que estava, se o segmento novo também a tiver.
  const back = String(form.get("voltar") ?? "");
  const keep = back.startsWith("/dashboard/") && isClientPath(back, segment.id, undefined);
  const response = goTo(keep ? back : "/dashboard/default");
  response.cookies.set(PRESENTATION_COOKIE, segment.id, {
    path: "/",
    maxAge: TWELVE_HOURS,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });
  return response;
}
