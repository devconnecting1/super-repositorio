import type { NextRequest, NextResponse } from "next/server";

import { requestDevice } from "@/lib/request-device";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Login } from "@/lib/supabase/proxy";

import { createHash } from "node:crypto";

/** Marca o que já foi anotado, para não gravar a cada página. */
const DEVICE_COOKIE = "sigra-aparelho";
const HOUR = 60 * 60;
const RETRY = 10 * 60;

/** Anota no banco o aparelho desta sessão: na primeira vez, quando muda e de hora em hora. Nunca lança erro. */
export async function rememberDevice(request: NextRequest, response: NextResponse, login: Login) {
  const { agent, ip } = requestDevice(request.headers);
  const mark = createHash("sha256").update(`${login.sessionId}|${agent}|${ip}`).digest("base64url");
  if (request.cookies.get(DEVICE_COOKIE)?.value === mark) return;

  const admin = createAdminClient();
  if (!admin) return;
  let saved = false;
  try {
    const { error } = await admin.rpc("record_session_device", {
      target_session: login.sessionId,
      target_user: login.userId,
      agent,
      address: ip,
    });
    saved = !error;
  } catch {
    // Sem banco agora: a página segue, e tenta de novo daqui a pouco.
  }

  response.cookies.set(DEVICE_COOKIE, mark, {
    path: "/",
    maxAge: saved ? HOUR : RETRY,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
