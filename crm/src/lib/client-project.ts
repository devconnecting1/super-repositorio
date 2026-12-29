// Peças do projeto de cada cliente que não falam com ninguém: o crachá (JWT) que o SIGRA assina para o banco
// daquele projeto, as chaves dele e o SQL que copia os dados.
import { createPrivateKey, generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";

export interface SigningKey {
  kty: "EC";
  crv: "P-256";
  kid: string;
  d: string;
  x: string;
  y: string;
}

export function newSigningKey(): SigningKey {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const { d, x, y } = privateKey.export({ format: "jwk" });
  return { kty: "EC", crv: "P-256", kid: randomUUID(), d: d as string, x: x as string, y: y as string };
}

/** Quem está pedindo, como o banco do cliente precisa saber. `client_id` é o app de IA conectado. */
export interface Claims {
  sub: string;
  email?: string;
  client_id?: string;
}

export const TOKEN_SECONDS = 600;

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/**
 * O login continua no projeto central. Para o banco do cliente, o servidor assina um crachá curto com a chave que
 * só aquele projeto aceita: `auth.uid()` lá é a mesma pessoa daqui, e as mesmas regras (RLS) valem.
 */
export function signToken(key: SigningKey, claims: Claims, now = Date.now()) {
  const issued = Math.floor(now / 1000);
  const body = `${encode({ alg: "ES256", typ: "JWT", kid: key.kid })}.${encode({
    ...claims,
    role: "authenticated",
    aud: "authenticated",
    iat: issued,
    exp: issued + TOKEN_SECONDS,
  })}`;
  const signature = sign("sha256", Buffer.from(body), {
    key: createPrivateKey({ key: { ...key }, format: "jwk" }),
    dsaEncoding: "ieee-p1363",
  });
  return `${body}.${signature.toString("base64url")}`;
}

export interface ApiKey {
  name: string;
  type?: string | null;
  api_key?: string | null;
}

/** A chave que pode ir ao navegador e a secreta, das duas gerações de chaves do Supabase. */
export function pickApiKeys(keys: ApiKey[]) {
  const find = (type: string, legacy: string) =>
    (keys.find((key) => key.type === type && key.api_key) ?? keys.find((key) => key.name === legacy && key.api_key))
      ?.api_key;
  const publishable = find("publishable", "anon");
  const secret = find("secret", "service_role");
  return publishable && secret ? { publishable, secret } : null;
}

/**
 * Os dados que moram no projeto de cada cliente, na ordem em que podem entrar. `key` ordena a leitura em páginas.
 */
export const DATA_TABLES = [
  { table: "clients", key: "id" },
  { table: "client_notes", key: "id" },
  { table: "tasks", key: "id" },
  { table: "charges", key: "id" },
  { table: "catalog_items", key: "id" },
  { table: "tickets", key: "id" },
  { table: "events", key: "id" },
  { table: "records", key: "id" },
  { table: "record_notes", key: "id" },
  { table: "record_photos", key: "id" },
  { table: "payment_accounts", key: "company_id" },
  { table: "gateway_customers", key: "client_id" },
  { table: "pix_keys", key: "company_id" },
  { table: "nfse_settings", key: "company_id" },
  { table: "nfse_notes", key: "id" },
  { table: "sent_emails", key: "id" },
  { table: "ai_log", key: "id" },
] as const;

export type DataTable = (typeof DATA_TABLES)[number]["table"];

/**
 * O que continua mandando no projeto central e é só espelhado no do cliente, para as regras do banco de lá
 * (equipe, plano, atraso e IA) valerem. `key` é a coluna que separa as linhas de uma mesma empresa.
 */
export const MIRRORED = [
  { table: "companies", owner: "id", key: null },
  { table: "company_members", owner: "company_id", key: "user_id" },
  { table: "subscriptions", owner: "company_id", key: "company_id" },
  { table: "agreed_prices", owner: "company_id", key: "company_id" },
  { table: "invoices", owner: "company_id", key: "id" },
  { table: "ai_settings", owner: "company_id", key: "company_id" },
  { table: "ai_connections", owner: "company_id", key: "id" },
] as const;

/**
 * No projeto de um cliente ninguém se cadastra: as contas são cópias das do central, criadas pelo SIGRA. Sem isto,
 * cada cópia ganharia uma empresa nova lá.
 */
export const CLIENT_ONLY_SQL = `
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$ begin return new; end; $$;
create or replace function private.sync_member() returns trigger
language plpgsql security definer set search_path = '' as $$ begin return new; end; $$;
`;

/**
 * Grava linhas exatamente como vieram: sem gatilhos, para número de pedido, datas e marcas não mudarem.
 * Repetir não duplica.
 */
export function copySql(table: DataTable, rows: object[]) {
  const json = JSON.stringify(rows);
  let quote = `$sigra_${randomBytes(8).toString("hex")}$`;
  while (json.includes(quote)) quote = `$sigra_${randomBytes(8).toString("hex")}$`;
  const insert = `begin;
set local session_replication_role = replica;
insert into public.${table} overriding system value
select * from json_populate_recordset(null::public.${table}, ${quote}${json}${quote}) on conflict do nothing;`;
  // O contador do registro da IA precisa passar dos números copiados.
  const counter =
    table === "ai_log"
      ? "\nselect setval(pg_get_serial_sequence('public.ai_log', 'id'), greatest((select max(id) from public.ai_log), 1));"
      : "";
  return `${insert}${counter}\ncommit;`;
}
