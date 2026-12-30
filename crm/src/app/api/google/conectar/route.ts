import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { LOGIN_PATH } from "@/lib/auth-paths";
import { GOOGLE_SERVICES, GOOGLE_STATE_COOKIE, INTEGRATIONS_PATH, isGoogleService } from "@/lib/google";
import { isGoogleReady } from "@/server/google/config";
import { authorizationUrl } from "@/server/google/oauth";
import { getPresentation, getSession } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

import { createHash, randomBytes } from "node:crypto";

/** Começa a conexão: guarda o pedido num cookie e leva a pessoa à tela do Google. */
export async function GET(request: NextRequest) {
  const service = request.nextUrl.searchParams.get("servico");
  const back = (result: string) => NextResponse.redirect(new URL(`${INTEGRATIONS_PATH}?google=${result}`, request.url));

  if (!isGoogleService(service)) return back("erro");
  if (await getPresentation()) return back("apresentacao");
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  // Sem o código, a volta para Integrações mostra o aviso de confirmação.
  if (await isSettingsLocked()) return back("erro");
  if (!isGoogleReady()) return back("indisponivel");

  // O estado e a chave de uso único garantem que a volta é deste pedido e desta pessoa.
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_STATE_COOKIE, [service, state, verifier, session.account.userId].join("."), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/google",
    maxAge: 600,
  });
  return NextResponse.redirect(authorizationUrl({ scope: GOOGLE_SERVICES[service].scope, state, challenge }));
}
