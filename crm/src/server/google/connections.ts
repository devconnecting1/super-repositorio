// As conexões guardadas. O token fica cifrado e só é aberto aqui, com a chave secreta do banco.
import { open, seal } from "@/lib/cofre";
import type { GoogleService } from "@/lib/google";
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import type { Session } from "../session";
import { GoogleError, refreshAccess, revokeAccess } from "./oauth";

/** O cofre amarra o token à pessoa e ao serviço: copiado para outra linha, não abre. */
const vaultOwner = (userId: string, service: GoogleService) => `${userId}:${service}`;

export interface Connection {
  service: GoogleService;
  email: string;
  connectedAt: string;
  /** O Google recusou o token: é preciso conectar de novo. */
  broken: boolean;
}

export interface StoredConnection {
  user_id: string;
  service: GoogleService;
  google_email: string;
  refresh_token_cipher: string;
}

/** As conexões de quem entrou, sem o token. */
export async function listConnections({ supabase, account }: Session): Promise<Connection[]> {
  const { data, error } = await supabase
    .from("google_connections")
    .select("service, google_email, connected_at, broken_at")
    .eq("user_id", account.userId);
  // Antes da migração a tabela não existe: a tela mostra que nada está conectado.
  if (error) {
    console.error("google: não consegui ler as conexões", error.message);
    return [];
  }
  return data.map((row) => ({
    service: row.service,
    email: row.google_email,
    connectedAt: row.connected_at,
    broken: row.broken_at !== null,
  }));
}

/** As linhas com o token: de uma pessoa ou de todos da empresa que conectaram o serviço. */
export async function storedConnections(
  admin: SupabaseAdmin,
  service: GoogleService,
  companyId: string,
  userId?: string,
): Promise<StoredConnection[]> {
  let query = admin
    .from("google_connections")
    .select("user_id, service, google_email, refresh_token_cipher")
    .eq("company_id", companyId)
    .eq("service", service);
  if (userId) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) {
    console.error("google: não consegui ler o acesso", error.message);
    return [];
  }
  return data;
}

export async function saveConnection(
  admin: SupabaseAdmin,
  connection: {
    userId: string;
    companyId: string;
    service: GoogleService;
    sub: string;
    email: string;
    refreshToken: string;
  },
) {
  const { userId, companyId, service, sub, email, refreshToken } = connection;
  const { error } = await admin.from("google_connections").upsert({
    user_id: userId,
    service,
    company_id: companyId,
    google_sub: sub,
    google_email: email,
    refresh_token_cipher: seal(refreshToken, vaultOwner(userId, service), "token-google"),
    connected_at: new Date().toISOString(),
    broken_at: null,
  });
  return !error;
}

/** Um token de acesso novo. null quando o Google ou o cofre não aceitam mais o guardado. */
export async function accessTokenFor(admin: SupabaseAdmin, row: StoredConnection) {
  const refreshToken = open(row.refresh_token_cipher, vaultOwner(row.user_id, row.service), "token-google");
  if (refreshToken) {
    try {
      return await refreshAccess(refreshToken);
    } catch (error) {
      if (!(error instanceof GoogleError && error.revoked)) throw error;
    }
  }
  await admin
    .from("google_connections")
    .update({ broken_at: new Date().toISOString() })
    .eq("user_id", row.user_id)
    .eq("service", row.service);
  return null;
}

/** Uma conexão que está para ser apagada: o suficiente para tirar o acesso no Google. */
export interface RevocableConnection {
  user_id: string;
  service: GoogleService;
  google_sub: string;
  refresh_token_cipher: string;
}

/**
 * Chamado depois de apagar a linha. No Google, cancelar um token derruba todos os acessos daquela conta a
 * este app, então só cancela quando nenhuma outra conexão usa a mesma conta.
 */
export async function revokeIfUnused(admin: SupabaseAdmin, row: RevocableConnection) {
  const others = await admin.from("google_connections").select("service").eq("google_sub", row.google_sub).limit(1);
  const token = open(row.refresh_token_cipher, vaultOwner(row.user_id, row.service), "token-google");
  if (token && !others.error && others.data.length === 0) await revokeAccess(token);
}

/** Apaga a conexão e tira o acesso no Google. */
export async function removeConnection(admin: SupabaseAdmin, userId: string, service: GoogleService) {
  const found = await admin
    .from("google_connections")
    .select("google_sub, refresh_token_cipher")
    .eq("user_id", userId)
    .eq("service", service)
    .maybeSingle();
  if (found.error) return false;
  if (!found.data) return true;

  const removed = await admin.from("google_connections").delete().eq("user_id", userId).eq("service", service);
  if (removed.error) return false;

  await revokeIfUnused(admin, { ...found.data, user_id: userId, service });
  return true;
}
