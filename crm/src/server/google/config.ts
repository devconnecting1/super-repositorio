// As chaves do Google vêm da Vercel: GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET. Só o servidor usa.
import { APP_CONFIG } from "@/config/app-config";
import { isVaultReady } from "@/lib/cofre";
import { GOOGLE_CALLBACK_PATH } from "@/lib/google";
import { createAdminClient } from "@/lib/supabase/admin";

export function googleCredentials() {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}

/** A conexão só abre com as chaves do Google, o cofre e a chave secreta do banco. */
export function isGoogleReady() {
  return googleCredentials() !== null && isVaultReady() && createAdminClient() !== null;
}

export function redirectUri() {
  return new URL(GOOGLE_CALLBACK_PATH, APP_CONFIG.url).href;
}
