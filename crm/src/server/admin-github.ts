// Login do GitHub do administrador, feito direto com o GitHub, sem passar pelo Supabase: ele não cria
// conta no SIGRA nem se mistura com as contas dos clientes, e só vale o que o GitHub responde nesta entrada.

import { z } from "zod";

import { APP_CONFIG } from "@/config/app-config";
import type { GithubLogin } from "@/lib/admin";

import { createHash, randomBytes } from "node:crypto";

export const GITHUB_STATE_COOKIE = "sigra-github";
export const GITHUB_STATE_PATH = "/admin/github";
const CALLBACK_PATH = "/admin/github/retorno";
const TIMEOUT_MS = 10_000;

const tokenSchema = z.object({ access_token: z.string().min(1) });
const userSchema = z.object({ id: z.number().int() });

// O mesmo endereço precisa estar no aplicativo criado no GitHub.
const callbackUrl = () => new URL(CALLBACK_PATH, APP_CONFIG.url).href;

/** O endereço do GitHub para autorizar e o que guardar no navegador para conferir a volta. */
export function startGithubLogin({ clientId }: GithubLogin) {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const url = new URL("https://github.com/login/oauth/authorize");
  // Sem "scope": o SIGRA só precisa saber qual conta é, não acessa repositórios nem e-mail.
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(),
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    allow_signup: "false",
    // Mostra a escolha de conta: quem tem mais de uma no navegador não fica preso na errada.
    prompt: "select_account",
  }).toString();
  return { url: url.href, cookie: `${state}.${verifier}` };
}

/** O número da conta do GitHub que acabou de autorizar, ou null. O token é usado só aqui e não é guardado. */
export async function githubUserId({ clientId, clientSecret }: GithubLogin, code: string, verifier: string) {
  const exchange = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      code_verifier: verifier,
      redirect_uri: callbackUrl(),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const token = tokenSchema.safeParse(await exchange.json());
  if (!token.success) return null;

  const response = await fetch("https://api.github.com/user", {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token.data.access_token}`,
      "user-agent": "SIGRA",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const user = userSchema.safeParse(await response.json());
  return user.success ? user.data.id : null;
}
