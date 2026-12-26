// O que quebra no servidor (página, rota, gravação), chamado por src/instrumentation.ts.
import type { Instrumentation } from "next";

import { deviceSummary, RELEASE } from "@/lib/errors";

import { recordAndSync } from "./record";

export const reportServerError: Instrumentation.onRequestError = async (error, request, context) => {
  const thrown = error instanceof Error ? error : new Error(String(error));
  const digest = "digest" in thrown ? String(thrown.digest) : "";
  // Mudar de tela e "não encontrado" passam por aqui como erro do Next.js, mas não são problema.
  if (digest.startsWith("NEXT_")) return;

  const agent = request.headers["user-agent"];
  await recordAndSync({
    level: "erro",
    source: "servidor",
    name: thrown.name,
    message: thrown.message,
    stack: thrown.stack,
    // "/app/(main)/dashboard/clientes/[id]/page" vira "/dashboard/clientes/[id]".
    route: context.routePath.replace(/^\/app(?=\/)/, "").replace(/\/(page|route)$/, "") || "/",
    release: RELEASE,
    device: deviceSummary(Array.isArray(agent) ? agent[0] : (agent ?? "")),
  });
};
