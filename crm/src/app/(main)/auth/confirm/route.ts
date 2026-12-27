import { type NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { mirrorCompany } from "@/server/client-project/mirror";
import { clearAdminView, restoreAdminView, setCompanyCookies } from "@/server/company-cookies";

/** Para onde leva o link do e-mail de confirmação. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createClient({ shortSession: false });

  if (code && supabase) {
    const { data: session, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await clearAdminView();
      await restoreAdminView(session.user?.email);
      const { data } = await supabase.from("companies").select("id, segment, team_size").maybeSingle();
      // Quem chegou por convite precisa da cópia da conta no projeto da empresa.
      if (data) await mirrorCompany(data.id);
      if (data) await setCompanyCookies(data.segment, data.team_size);
      return NextResponse.redirect(new URL("/boas-vindas", request.url));
    }
  }

  // Link aberto em outro navegador: o e-mail já foi confirmado, falta só entrar.
  return NextResponse.redirect(new URL("/auth/v2/login?confirmado=1", request.url));
}
