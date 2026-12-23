import { NextResponse } from "next/server";

import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, adminToken, isAdminCode } from "@/lib/admin";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

/** Endereço relativo: vale em qualquer domínio em que o site esteja. */
function goTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { location } });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const input = form.get("codigo");
  const token = adminToken();

  if (token === null || typeof input !== "string" || !isAdminCode(input)) {
    // Sem banco de dados não há como contar tentativas; a espera atrapalha quem chuta.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return goTo("/admin?erro=1");
  }

  const response = goTo("/dashboard/crm");
  const options = {
    path: "/",
    maxAge: THIRTY_DAYS,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  } as const;
  response.cookies.set(ADMIN_COOKIE, token, { ...options, httpOnly: true });
  response.cookies.set(ADMIN_VIEW_COOKIE, "admin", options);
  return response;
}
