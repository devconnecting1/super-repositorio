import { type NextRequest, NextResponse } from "next/server";

import { ADMIN_GITHUB_ID, githubAdminToken, githubLogin, sameSecret } from "@/lib/admin";
import { GITHUB_STATE_COOKIE, GITHUB_STATE_PATH, githubUserId } from "@/server/admin-github";
import { grantAdminView } from "@/server/admin-view";
import { isSignedIn } from "@/server/session";

/** Redireciona e apaga o que foi guardado para esta ida ao GitHub: serve para uma volta só. */
function finish(location: string) {
  const response = new NextResponse(null, { status: 303, headers: { location } });
  response.cookies.set(GITHUB_STATE_COOKIE, "", { path: GITHUB_STATE_PATH, maxAge: 0 });
  return response;
}

/** A volta do GitHub. Só libera se a conta que acabou de autorizar for a do desenvolvedor. */
export async function GET(request: NextRequest) {
  const config = githubLogin();
  const [state, verifier] = request.cookies.get(GITHUB_STATE_COOKIE)?.value.split(".") ?? [];
  const code = request.nextUrl.searchParams.get("code");
  const returned = request.nextUrl.searchParams.get("state") ?? "";

  // Sem o mesmo "state" que saiu daqui, este pedido não começou neste navegador.
  if (!config || !state || !verifier || !code || !sameSecret(returned, state)) return finish("/admin?erro=github");

  const id = await githubUserId(config, code, verifier).catch(() => null);
  if (id === null) return finish("/admin?erro=github");
  if (id !== ADMIN_GITHUB_ID) return finish("/admin?erro=conta");

  const token = githubAdminToken();
  if (!token) return finish("/admin?erro=github");

  // Sem conta no SIGRA, o painel pediria o login, e entrar apaga esta visão: fica na página do administrador.
  const response = finish((await isSignedIn()) ? "/dashboard/default" : "/admin");
  grantAdminView(response, token);
  return response;
}
