// SÓ NA MÁQUINA DE TESTE: entra com um usuário fictício sem digitar senha. Nunca vai para o repositório.
import { type NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { setCompanyCookies } from "@/server/company-cookies";

export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("quem") === "corretora" ? "renata@ipe.example" : "marina@ipe.example";
  const supabase = await createClient({ shortSession: false });
  if (!supabase) return new NextResponse("sem banco", { status: 500 });
  const { error } = await supabase.auth.signInWithPassword({ email, password: "senha-de-teste" });
  if (error) return new NextResponse(error.message, { status: 500 });
  const { data } = await supabase.from("companies").select("segment, team_size").maybeSingle();
  if (data) await setCompanyCookies(data.segment, data.team_size);
  const to = request.nextUrl.searchParams.get("para") || "/dashboard/clientes";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return NextResponse.redirect(new URL(to, `https://${host}`));
}
