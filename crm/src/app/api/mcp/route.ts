// O servidor MCP do SIGRA: o endereço que a pessoa cola no Claude, no ChatGPT ou em outro app de IA.
import { createMcpHandler } from "@modelcontextprotocol/server";

import { MCP_PATH, siteOrigin } from "@/lib/ai";
import { identifyCaller } from "@/server/ai/token";
import { buildServer } from "@/server/ai/tools";

/** Pedidos vindos de um navegador só valem destes endereços. Os apps de IA chamam pelo servidor, sem Origin. */
const ORIGINS = new Set(["https://claude.ai", "https://claude.com", "https://chatgpt.com", "https://chat.openai.com"]);

const DESCRIPTIONS = {
  "no-token": "Entre no SIGRA para autorizar este app.",
  invalid: "O acesso venceu ou não vale. Autorize de novo.",
  disconnected: "Esta conexão foi desligada no SIGRA. Remova o SIGRA do app de IA e adicione de novo.",
  unavailable: "O SIGRA não está disponível agora.",
};

function refuse(origin: string, reason: keyof typeof DESCRIPTIONS) {
  if (reason === "unavailable") return Response.json({ error: DESCRIPTIONS[reason] }, { status: 503 });
  const metadata = `${origin}/.well-known/oauth-protected-resource${MCP_PATH}`;
  const challenge = [
    `resource_metadata="${metadata}"`,
    'scope="email"',
    ...(reason === "no-token" ? [] : ['error="invalid_token"']),
  ].join(", ");
  return Response.json(
    { error: DESCRIPTIONS[reason] },
    { status: 401, headers: { "WWW-Authenticate": `Bearer ${challenge}` } },
  );
}

async function handle(request: Request) {
  const origin = siteOrigin(request.headers, new URL(request.url).origin);
  const from = request.headers.get("origin");
  if (from && from !== origin && !ORIGINS.has(from)) return new Response(null, { status: 403 });

  const caller = await identifyCaller(request.headers.get("authorization"));
  if (!caller.ok) return refuse(origin, caller.reason);

  // Um servidor por pedido, sem sessão guardada: atende o protocolo novo e o anterior.
  // As ferramentas só mexem em dados da empresa: recebem o banco onde eles moram.
  const context = { supabase: caller.db, userId: caller.userId, status: caller.status };
  const handler = createMcpHandler(() => buildServer(context), { legacy: "stateless" });
  return handler.fetch(request);
}

export { handle as DELETE, handle as GET, handle as POST };
