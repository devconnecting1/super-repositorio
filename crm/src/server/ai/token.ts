// Quem está pedindo ao servidor MCP: só um app de IA autorizado, com o token que o Supabase emitiu para ele.
import { createClient } from "@supabase/supabase-js";

import type { AiStatus } from "@/lib/ai";
import { supabaseConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseServer } from "@/lib/supabase/server";
import { dataProject, userClient } from "@/server/client-project/data";
import { reportWarning } from "@/server/errors/watch";

export type Caller =
  | { ok: true; supabase: SupabaseServer; db: SupabaseServer; userId: string; status: AiStatus }
  | { ok: false; reason: "no-token" | "invalid" | "disconnected" | "unavailable" };

export async function identifyCaller(authorization: string | null): Promise<Caller> {
  const config = supabaseConfig();
  if (!config) return { ok: false, reason: "unavailable" };
  const token = /^Bearer\s+(\S+)$/i.exec(authorization ?? "")?.[1];
  if (!token) return { ok: false, reason: "no-token" };

  // O token vai em cada pedido ao banco: as regras de lá valem para a pessoa e para o app.
  const supabase = createClient<Database>(config.url, config.key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  }) as unknown as SupabaseServer;

  // Confere a assinatura e a validade do token.
  const { data, error } = await supabase.auth.getClaims(token);
  const claims = data?.claims;
  // Sem client_id é a sessão do site, que não vale aqui: só tokens emitidos para um app.
  if (error || !claims?.sub || !claims.client_id) return { ok: false, reason: "invalid" };

  const status = await supabase.rpc("ai_status");
  if (status.error) {
    reportWarning("ia: não consegui conferir a conexão", status.error.message);
    return { ok: false, reason: "unavailable" };
  }
  if (!status.data) return { ok: false, reason: "disconnected" };

  const project = await dataProject(status.data.company_id);
  const db = project
    ? userClient(project, { sub: claims.sub, email: claims.email, client_id: String(claims.client_id) })
    : supabase;
  return { ok: true, supabase, db, userId: claims.sub, status: status.data };
}
