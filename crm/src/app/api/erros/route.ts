// Onde o navegador avisa que algo quebrou. Não pede login (o erro pode ser na tela de entrar), então qualquer um
// consegue chamar: só vale do próprio site, com tamanho e quantidade limitados, e o texto é tratado como dado.
import { after } from "next/server";

import { z } from "zod";

import { deviceSummary, TRAIL_MAX } from "@/lib/errors";
import { recordAndSync } from "@/server/errors/record";

import { createHmac } from "node:crypto";

const MAX_BYTES = 16_000;

const schema = z.object({
  kind: z.enum(["janela", "promessa", "tela"]),
  name: z.string().max(200),
  message: z.string().max(1000),
  stack: z.string().max(4000),
  path: z.string().max(500),
  trail: z.array(z.string().max(200)).max(TRAIL_MAX),
  release: z.string().max(40),
});

function reply(status: number) {
  return new Response(null, { status });
}

/** O navegador manda o Origin em todo POST: outro site não consegue usar este endereço pelo navegador de alguém. */
function fromThisSite(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return Boolean(origin && host && URL.canParse(origin) && new URL(origin).host === host);
}

export async function POST(request: Request) {
  if (!fromThisSite(request)) return reply(403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return reply(413);
  const text = await request.text();
  if (text.length > MAX_BYTES) return reply(413);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return reply(400);
  const { name, message, stack, path, trail, release } = parsed.data;

  // Sem a chave secreta não há onde guardar. O IP vira um resumo com ela: não dá para voltar ao número.
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return reply(204);
  // A Vercel preenche este cabeçalho com o endereço de quem chamou.
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const ipHash = createHmac("sha256", secret).update(`erros:${forwarded}`).digest("hex");
  const device = deviceSummary(request.headers.get("user-agent") ?? "");

  after(() =>
    recordAndSync(
      {
        level: name === "ChunkLoadError" ? "aviso" : "erro",
        source: "navegador",
        name,
        message,
        stack,
        route: path,
        trail,
        release,
        device,
      },
      ipHash,
    ),
  );
  return reply(204);
}
