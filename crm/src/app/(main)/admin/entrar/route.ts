import { NextResponse } from "next/server";

import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, adminToken, isAdminCode } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSignedIn } from "@/server/session";

const THIRTY_DAYS = 60 * 60 * 24 * 30;
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

/** Endereço relativo: vale em qualquer domínio em que o site esteja. */
function goTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { location } });
}

export async function POST(request: Request) {
  const database = createAdminClient();
  // A Vercel preenche este cabeçalho com o endereço de quem chamou.
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0].trim().slice(0, 64) || "desconhecido";

  if (database) {
    const since = new Date(Date.now() - WINDOW_MS).toISOString();
    const recent = await database
      .from("admin_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .gte("created_at", since);
    if ((recent.count ?? 0) >= MAX_ATTEMPTS) return goTo("/admin?erro=espera");
  }

  const form = await request.formData();
  const input = form.get("codigo");
  const token = adminToken();

  if (token === null || typeof input !== "string" || !isAdminCode(input)) {
    // Cada erro é contado; a espera atrapalha quem chuta, mesmo sem o banco.
    await database?.from("admin_attempts").insert({ ip });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return goTo("/admin?erro=1");
  }

  // Sem conta, o painel pediria o login, e entrar apaga esta visão: fica nesta página.
  const response = goTo((await isSignedIn()) ? "/dashboard/crm" : "/admin");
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
