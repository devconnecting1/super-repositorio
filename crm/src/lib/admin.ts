// Visão de administrador sem banco de dados. Há dois jeitos de entrar:
// 1. login do GitHub, liberado só para a conta do desenvolvedor. Usa SIGRA_GITHUB_CLIENT_ID e
//    SIGRA_GITHUB_CLIENT_SECRET, criadas na Vercel;
// 2. o código de SIGRA_ADMIN_CODE, que fica até o login do GitHub ser testado no ar.
// Sem nenhum dos dois configurado, essa visão fica fechada.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "sigra-admin";
/** Fica no navegador em que o administrador apagou a própria conta, até ela ser criada de novo. */
export const ADMIN_RETURN_COOKIE = "sigra-admin-volta";
/** Quanto tempo a visão de administrador dura neste navegador, em segundos. */
export const ADMIN_MAX_AGE = 60 * 60 * 24 * 30;
/** A única conta do GitHub que abre o administrador: devconnecting1. O número não muda se o nome mudar. */
export const ADMIN_GITHUB_ID = 324210814;

function adminCode() {
  return process.env.SIGRA_ADMIN_CODE?.trim() || null;
}

/** As chaves do login do GitHub, ou null enquanto não forem criadas na Vercel. */
export function githubLogin() {
  const clientId = process.env.SIGRA_GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.SIGRA_GITHUB_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export type GithubLogin = NonNullable<ReturnType<typeof githubLogin>>;

/** Compara sem entregar, pelo tempo de resposta, quanto do valor estava certo. */
export function sameSecret(a: string, b: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function isCodeConfigured() {
  return adminCode() !== null;
}

export function isAdminConfigured() {
  return isCodeConfigured() || githubLogin() !== null;
}

export function isAdminCode(input: string) {
  const code = adminCode();
  return code !== null && sameSecret(input.trim(), code);
}

/** O que vai no cookie de quem digitou o código: assinado com ele, então trocar o código derruba quem entrou. */
export function adminToken() {
  const code = adminCode();
  return code === null ? null : createHmac("sha256", code).update("sigra-admin-v1").digest("hex");
}

function signGithubPass(secret: string, expires: number) {
  return createHmac("sha256", secret).update(`sigra-admin-github-v1:${ADMIN_GITHUB_ID}:${expires}`).digest("hex");
}

/**
 * O que vai no cookie de quem entrou pelo GitHub: leva a validade e é assinado com o segredo do
 * aplicativo, então trocar o segredo derruba quem entrou. Só chamar depois de o GitHub confirmar a conta.
 */
export function githubAdminToken() {
  const config = githubLogin();
  if (!config) return null;
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE;
  return `github.${expires}.${signGithubPass(config.clientSecret, expires)}`;
}

function isGithubAdminToken(value: string) {
  const config = githubLogin();
  const [kind, expires, signature, extra] = value.split(".");
  if (!config || kind !== "github" || !signature || extra !== undefined) return false;
  const until = Number(expires);
  if (!Number.isInteger(until) || until * 1000 <= Date.now()) return false;
  return sameSecret(signature, signGithubPass(config.clientSecret, until));
}

export function isAdminToken(value: string | undefined) {
  if (value === undefined) return false;
  const token = adminToken();
  return (token !== null && sameSecret(value, token)) || isGithubAdminToken(value);
}

type AdminKind = "code" | "github";

/** O segredo que assina a marca de volta é o mesmo do jeito de entrar: trocar o segredo derruba a marca. */
function returnSecret(kind: AdminKind) {
  return kind === "github" ? (githubLogin()?.clientSecret ?? null) : adminCode();
}

function signReturn(secret: string, expires: number, email: string) {
  return createHmac("sha256", secret)
    .update(`sigra-admin-volta-v1:${expires}:${email.trim().toLowerCase()}`)
    .digest("hex");
}

/**
 * A marca deixada quando o administrador apaga a conta, ou null para quem não está como administrador.
 * Vale só para o mesmo e-mail, que não vai escrito nela: só a assinatura.
 */
export function adminReturnMark(token: string | undefined, email: string) {
  if (token === undefined || !isAdminToken(token)) return null;
  const kind: AdminKind = token.startsWith("github.") ? "github" : "code";
  const secret = returnSecret(kind);
  if (!secret) return null;
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE;
  return `${kind}.${expires}.${signReturn(secret, expires, email)}`;
}

/** O passe de administrador para quem recriou a conta, ou null se a marca é de outro e-mail ou já venceu. */
export function adminTokenFromReturn(mark: string | undefined, email: string) {
  const [kind, expires, signature, extra] = mark?.split(".") ?? [];
  if ((kind !== "code" && kind !== "github") || !signature || extra !== undefined) return null;
  const secret = returnSecret(kind);
  const until = Number(expires);
  if (!secret || !Number.isInteger(until) || until * 1000 <= Date.now()) return null;
  if (!sameSecret(signature, signReturn(secret, until, email))) return null;
  return kind === "github" ? githubAdminToken() : adminToken();
}
