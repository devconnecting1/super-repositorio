import { cookies } from "next/headers";
import { after, type NextRequest, NextResponse } from "next/server";

import { LOGIN_PATH } from "@/lib/auth-paths";
import { GOOGLE_SERVICES, GOOGLE_STATE_COOKIE, INTEGRATIONS_PATH, isGoogleService } from "@/lib/google";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";
import { copyToAgenda, upcomingEvents } from "@/server/google/agenda";
import { isGoogleReady } from "@/server/google/config";
import { saveConnection } from "@/server/google/connections";
import { exchangeCode } from "@/server/google/oauth";
import { getSession } from "@/server/session";
import { isSettingsLocked } from "@/server/settings-lock";

/** A volta do Google: troca o código pelo acesso e guarda cifrado. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const cookieStore = await cookies();
  const [service, state, verifier, userId] = (cookieStore.get(GOOGLE_STATE_COOKIE)?.value ?? "").split(".");
  // Cada pedido vale uma vez só.
  cookieStore.set(GOOGLE_STATE_COOKIE, "", { path: "/api/google", maxAge: 0 });

  const back = (result: string) => {
    const url = new URL(INTEGRATIONS_PATH, request.url);
    url.searchParams.set("google", result);
    return NextResponse.redirect(url);
  };

  if (!isGoogleService(service) || !state || !verifier || params.get("state") !== state) return back("expirou");
  const session = await getSession();
  if (!session || session.account.userId !== userId) return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  if (await isSettingsLocked()) return back("erro");
  if (params.get("error")) return back(params.get("error") === "access_denied" ? "negado" : "erro");

  const code = params.get("code");
  const admin = createAdminClient();
  if (!code || !admin || !isGoogleReady()) return back("erro");

  try {
    const grant = await exchangeCode(code, verifier);
    // A pessoa pode desmarcar a permissão na tela do Google. Sem ela, nada é guardado.
    if (!grant.scopes.includes(GOOGLE_SERVICES[service].scope)) return back("sem-permissao");

    const saved = await saveConnection(admin, {
      userId: session.account.userId,
      companyId: session.account.companyId,
      service,
      sub: grant.sub,
      email: grant.email,
      refreshToken: grant.refreshToken,
    });
    if (!saved) return back("erro");

    if (service === "agenda") {
      const events = await upcomingEvents(session);
      // Depois da resposta, para a pessoa não esperar.
      after(() => copyToAgenda(grant.accessToken, events));
    }
    return back(service);
  } catch (error) {
    reportWarning("google: não consegui conectar", error);
    return back("erro");
  }
}
