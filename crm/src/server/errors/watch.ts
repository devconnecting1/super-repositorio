// Avisos: o que o servidor contornou sem quebrar a tela. A pessoa viu "não consegui" e ninguém mais soube, porque
// a construção do site tira os console.* (next.config.mjs). Aqui eles vão para a lista de erros.
import { after } from "next/server";

import { RELEASE, scrub } from "@/lib/errors";

import { recordAndSync } from "./record";

/** Depois da resposta, para não atrasar quem espera. */
function later(task: () => Promise<void>) {
  try {
    after(task);
  } catch {
    // Fora de um pedido não há "depois": roda já. A tarefa nunca lança erro.
    void task();
  }
}

function messageOf(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) return String(error.message);
  return "";
}

/** `where` diz o que se tentava fazer: "assinatura: não consegui registrar o pedido". */
export function reportWarning(where: string, error?: unknown) {
  // As duas primeiras linhas são a mensagem e este arquivo.
  const stack = new Error().stack?.split("\n").slice(2).join("\n");
  const detail = messageOf(error);
  later(() =>
    recordAndSync({
      level: "aviso",
      source: "servidor",
      name: "Aviso",
      message: detail ? `${where}: ${detail}` : where,
      stack,
      release: RELEASE,
    }),
  );
}

/** Recusas que fazem parte do funcionamento: sem linha, repetido de propósito e sessão vencida. */
const EXPECTED = new Set(["PGRST116", "23505", "PGRST301", "PGRST303"]);

/** O fetch do Supabase no servidor: quando o banco ou o armazenamento recusa um pedido, vira um aviso. */
export const watchedFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.ok || response.status === 401) return response;

  const url = new URL(input instanceof Request ? input.url : input);
  const found = /^\/(rest|storage)\/v1\/(.*)$/.exec(url.pathname);
  if (!found) return response;

  // Só o começo do caminho: o resto pode ser o nome de um arquivo do cliente.
  const target = found[2].split("/").slice(0, 2).join("/");
  const method = init?.method ?? "GET";
  const copy = response.clone();
  later(async () => {
    const body = (await copy.json().catch(() => null)) as { code?: string; message?: string } | null;
    if (body?.code && EXPECTED.has(body.code)) return;
    const detail = scrub([body?.code, body?.message].filter(Boolean).join(" "));
    await recordAndSync({
      level: "aviso",
      source: "servidor",
      name: "AvisoDoBanco",
      message: `${method} respondeu ${response.status}${detail ? `: ${detail}` : ""}`,
      // A tabela ou a função que recusou: é o que o título do Issue mostra.
      route: `${found[1]}/${target}`,
      release: RELEASE,
    });
  });
  return response;
};
