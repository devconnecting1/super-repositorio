// As chamadas ao Google para pedir, renovar e cancelar o acesso. Só o servidor usa.
import { googleCredentials, redirectUri } from "./config";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";

/** Nenhuma chamada ao Google prende a tela por mais que isso. */
export const GOOGLE_TIMEOUT_MS = 10_000;

/** `revoked`: o Google não aceita mais este acesso, e só conectar de novo resolve. */
export class GoogleError extends Error {
  constructor(
    message: string,
    readonly revoked = false,
  ) {
    super(message);
    this.name = "GoogleError";
  }
}

function requireCredentials() {
  const credentials = googleCredentials();
  if (!credentials) throw new GoogleError("Google sem chaves");
  return credentials;
}

/** A tela do Google onde a pessoa escolhe a conta e permite o acesso. */
export function authorizationUrl({ scope, state, challenge }: { scope: string; state: string; challenge: string }) {
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: requireCredentials().id,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: `openid email ${scope}`,
    // "offline" devolve o token que vale depois que a pessoa sai; "consent" garante que ele venha sempre.
    access_type: "offline",
    prompt: "consent select_account",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return url.href;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
  error?: string;
}

async function requestToken(params: Record<string, string>) {
  const { id, secret } = requireCredentials();
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ ...params, client_id: id, client_secret: secret }),
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as TokenResponse;
  if (!response.ok || !data.access_token) {
    throw new GoogleError(`token: ${data.error ?? response.status}`, data.error === "invalid_grant");
  }
  return { ...data, access_token: data.access_token };
}

/** Quem é a conta. O id_token vem direto do Google por HTTPS, então basta ler o conteúdo. */
function readIdentity(idToken: string | undefined) {
  const payload = idToken?.split(".")[1];
  if (!payload) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: unknown; email?: unknown };
    if (typeof data.sub !== "string" || typeof data.email !== "string") return null;
    return { sub: data.sub, email: data.email };
  } catch {
    return null;
  }
}

export async function exchangeCode(code: string, verifier: string) {
  const data = await requestToken({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: redirectUri(),
  });
  const identity = readIdentity(data.id_token);
  if (!data.refresh_token || !identity) throw new GoogleError("resposta incompleta");
  const scopes = (data.scope ?? "").split(" ");
  return { ...identity, scopes, accessToken: data.access_token, refreshToken: data.refresh_token };
}

export async function refreshAccess(refreshToken: string) {
  const data = await requestToken({ grant_type: "refresh_token", refresh_token: refreshToken });
  return data.access_token;
}

/** Tira o acesso também no Google. Se falhar, o token já foi apagado do SIGRA. */
export async function revokeAccess(refreshToken: string) {
  await fetch(REVOKE_URL, {
    method: "POST",
    body: new URLSearchParams({ token: refreshToken }),
    signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
  }).catch(() => null);
}
