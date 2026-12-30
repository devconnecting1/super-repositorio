// Diz ao app de IA onde pedir o acesso (RFC 9728): quem faz o login é o Supabase do SIGRA.
import { AI_MODULE_KEYS, MCP_PATH, siteOrigin } from "@/lib/ai";
import { parseScope } from "@/lib/ai-connect";
import { supabaseConfig } from "@/lib/supabase/config";

export async function GET(request: Request, context: { params: Promise<{ path?: string[] }> }) {
  const config = supabaseConfig();
  const { path = [] } = await context.params;
  const wanted = path.length ? `/${path.join("/")}` : MCP_PATH;
  // /api/mcp e os endereços com só leitura ou partes: o "resource" tem que ser igual ao que a pessoa colou.
  const known =
    wanted === MCP_PATH ||
    (wanted.startsWith(`${MCP_PATH}/`) && parseScope(wanted.slice(MCP_PATH.length + 1).split("/"), AI_MODULE_KEYS));
  if (!config || !known) return new Response(null, { status: 404 });

  return Response.json(
    {
      resource: `${siteOrigin(request.headers, new URL(request.url).origin)}${wanted}`,
      authorization_servers: [`${config.url.replace(/\/$/, "")}/auth/v1`],
      scopes_supported: ["email"],
      bearer_methods_supported: ["header"],
      resource_name: "SIGRA",
    },
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
}
