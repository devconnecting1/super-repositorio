// Supabase de mentira para testar o SIGRA: Postgres em memória (PGlite) com as migrações de verdade,
// gatilhos e RLS incluídos. Só o login, a API REST e o armazenamento são imitados.
import { PGlite } from "@electric-sql/pglite";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIGRATIONS = process.argv[2];
const PORT = Number(process.env.FALSO_PORT || 54321);
const PUBLIC_URL = process.env.FALSO_PUBLIC_URL || `http://127.0.0.1:${PORT}`;
const SERVICE_KEY = "chave-secreta-falsa";
const SECRET = "segredo-so-de-teste";

const MOCK = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb default '{}'::jsonb, last_sign_in_at timestamptz);
create table auth.passwords (user_id uuid primary key references auth.users (id) on delete cascade, hash text not null);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb default '{}'::jsonb, created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated, service_role;
grant execute on function storage.foldername(text) to authenticated;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`;

const db = new PGlite();
await db.exec(MOCK);
for (const file of fs.readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort()) {
  await db.exec(fs.readFileSync(path.join(MIGRATIONS, file), "utf8"));
}

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (text) => crypto.createHmac("sha256", SECRET).update(text).digest("base64url");
function token(payload) {
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(payload)}`;
  return `${body}.${sign(body)}`;
}
function verify(value) {
  const [header, payload, signature] = String(value || "").split(".");
  if (!signature || sign(`${header}.${payload}`) !== signature) return null;
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  return claims.exp * 1000 > Date.now() ? claims : null;
}
const hash = (password) => crypto.createHash("sha256").update(password).digest("hex");
const refreshTokens = new Map();

async function userOf(id) {
  const { rows } = await db.query("select id, email, raw_user_meta_data from auth.users where id = $1", [id]);
  const row = rows[0];
  return row && { id: row.id, aud: "authenticated", role: "authenticated", email: row.email, user_metadata: row.raw_user_meta_data, app_metadata: {}, created_at: new Date().toISOString() };
}
async function session(id) {
  const user = await userOf(id);
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const refresh = crypto.randomBytes(16).toString("hex");
  refreshTokens.set(refresh, id);
  const access = token({ sub: id, email: user.email, role: "authenticated", aud: "authenticated", exp, user_metadata: user.user_metadata });
  return { access_token: access, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: refresh, user };
}

export async function createUser(email, password, data) {
  const { rows } = await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [email, JSON.stringify(data || {})]);
  await db.query("insert into auth.passwords values ($1, $2)", [rows[0].id, hash(password)]);
  return rows[0].id;
}

const authError = (status, code, msg) => ({ status, body: { code: status, error_code: code, msg } });

async function auth(method, url, body, bearer) {
  const route = url.pathname.replace("/auth/v1/", "");
  if (route === ".well-known/jwks.json") return { body: { keys: [] } };
  if (route === "signup") {
    const exists = await db.query("select 1 from auth.users where email = $1", [body.email]);
    if (exists.rows.length) return authError(422, "user_already_exists", "User already registered");
    try {
      return { body: await session(await createUser(body.email, body.password, body.data)) };
    } catch (error) {
      console.log("signup recusado:", error.message);
      return authError(500, "unexpected_failure", "Database error saving new user");
    }
  }
  if (route === "token") {
    if (url.searchParams.get("grant_type") === "refresh_token") {
      const id = refreshTokens.get(body.refresh_token);
      return id && (await userOf(id)) ? { body: await session(id) } : authError(400, "refresh_token_not_found", "no");
    }
    const { rows } = await db.query("select u.id from auth.users u join auth.passwords p on p.user_id = u.id where u.email = $1 and p.hash = $2", [body.email, hash(body.password)]);
    return rows.length ? { body: await session(rows[0].id) } : authError(400, "invalid_credentials", "Invalid login credentials");
  }
  if (route === "logout") return { status: 204 };
  if (route === "user") {
    const claims = verify(bearer);
    const user = claims && (await userOf(claims.sub));
    if (!user) return authError(403, "user_not_found", "User from sub claim in JWT does not exist");
    if (method === "PUT" && body.data) {
      await db.query("update auth.users set raw_user_meta_data = raw_user_meta_data || $2 where id = $1", [claims.sub, JSON.stringify(body.data)]);
      return { body: await userOf(claims.sub) };
    }
    return { body: user };
  }
  if (route.startsWith("admin/users/") && bearer === SERVICE_KEY) {
    const id = route.split("/")[2];
    const user = await userOf(id);
    if (!user) return authError(404, "user_not_found", "User not found");
    if (method === "DELETE") await db.query("delete from auth.users where id = $1", [id]);
    return { body: method === "DELETE" ? {} : user };
  }
  return { status: 404, body: { msg: "sem rota" } };
}

function roleOf(bearer) {
  if (bearer === SERVICE_KEY) return ["service_role", ""];
  const claims = verify(bearer);
  return claims ? ["authenticated", claims.sub] : ["anon", ""];
}

async function as(bearer, run) {
  const [role, sub] = roleOf(bearer);
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [sub]);
    await tx.exec(`set local role ${role}`);
    return run(tx);
  });
}

/** Separa por vírgula só o que está fora de parênteses. */
function split(text) {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else current += char;
  }
  if (current) parts.push(current);
  return parts;
}
const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error(`nome inválido: ${name}`);
  return name;
};

function columns(select, alias) {
  return split(select || "*").map((item) => {
    const embed = item.match(/^([a-z_]+)\((.*)\)$/);
    if (embed) {
      const [, table, inner] = embed;
      const key = table === "companies" ? "company_id" : `${table.replace(/s$/, "")}_id`;
      return `(select row_to_json(x) from (select ${columns(inner, "e")} from public.${ident(table)} e where e.id = ${alias}.${key}) x) as ${table}`;
    }
    return item === "*" ? `${alias}.*` : `${alias}.${ident(item)}`;
  }).join(", ");
}

function condition(column, expression, params) {
  let negate = false;
  if (expression.startsWith("not.")) {
    negate = true;
    expression = expression.slice(4);
  }
  const dot = expression.indexOf(".");
  const op = expression.slice(0, dot);
  let value = expression.slice(dot + 1);
  const col = `t.${ident(column)}`;
  let sql;
  if (op === "is") sql = `${col} is ${value === "null" ? "null" : value === "true" ? "true" : "false"}`;
  else if (op === "in") {
    const list = split(value.slice(1, -1)).map((item) => item.replace(/^"|"$/g, ""));
    sql = list.length ? `${col} in (${list.map((item) => `$${params.push(item)}`).join(", ")})` : "false";
  } else {
    const operator = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like", ilike: "ilike" }[op];
    if (!operator) throw new Error(`operador ${op}`);
    value = value.replace(/^"|"$/g, "");
    sql = `${col} ${operator} $${params.push(value)}`;
  }
  return negate ? `not (${sql})` : sql;
}

function where(search, params) {
  const clauses = [];
  for (const [key, value] of search) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(key)) continue;
    if (key === "or") {
      const items = split(value.slice(1, -1)).map((item) => {
        const dot = item.indexOf(".");
        return condition(item.slice(0, dot), item.slice(dot + 1), params);
      });
      clauses.push(`(${items.join(" or ")})`);
    } else clauses.push(condition(key, value, params));
  }
  return clauses.length ? ` where ${clauses.join(" and ")}` : "";
}

const orderBy = (order) =>
  order
    ? ` order by ${order.split(",").map((item) => {
        const [column, direction, nulls] = item.split(".");
        return `t.${ident(column)}${direction === "desc" ? " desc" : ""}${nulls === "nullslast" ? " nulls last" : ""}`;
      }).join(", ")}`
    : "";

async function rest(method, url, body, bearer, headers) {
  const table = ident(url.pathname.replace("/rest/v1/", ""));
  const search = url.searchParams;
  const select = search.get("select");
  const prefer = headers.prefer || "";
  const params = [];
  let sql;
  if (method === "GET" || method === "HEAD") {
    sql = `select ${columns(select, "t")} from public.${table} t${where(search, params)}${orderBy(search.get("order"))}`;
    if (search.get("limit")) sql += ` limit ${Number(search.get("limit"))}`;
    if (search.get("offset")) sql += ` offset ${Number(search.get("offset"))}`;
  } else if (method === "POST") {
    const list = Array.isArray(body) ? body : [body];
    const keys = [...new Set(list.flatMap((row) => Object.keys(row)))].map(ident);
    params.push(JSON.stringify(list));
    sql = `insert into public.${table} (${keys.join(", ")}) select ${keys.join(", ")} from json_populate_recordset(null::public.${table}, $1::json)`;
    if (prefer.includes("resolution=merge-duplicates")) {
      const target = search.get("on_conflict") || (["payment_accounts", "subscriptions", "nfse_settings", "agreed_prices"].includes(table) ? "company_id" : "id");
      sql += ` on conflict (${target}) do update set ${keys.map((key) => `${key} = excluded.${key}`).join(", ")}`;
    }
    sql += " returning *";
  } else if (method === "PATCH") {
    const keys = Object.keys(body).map(ident);
    params.push(JSON.stringify(body));
    const clause = where(search, params);
    sql = `update public.${table} t set ${keys.map((key) => `${key} = r.${key}`).join(", ")} from json_populate_record(null::public.${table}, $1::json) r${clause} returning t.*`;
  } else if (method === "DELETE") {
    sql = `delete from public.${table} t${where(search, params)} returning *`;
  } else return { status: 405, body: {} };

  const writes = method !== "GET" && method !== "HEAD";
  const returning = !writes || (select !== null && prefer.includes("return=representation"));
  const wrapped = writes
    ? returning
      ? `with t as (${sql}) select coalesce(json_agg(q), '[]') as data from (select ${columns(select, "t")} from t) q`
      : sql
    : `select coalesce(json_agg(q), '[]') as data from (${sql}) q`;
  const result = await as(bearer, (tx) => tx.query(wrapped, params));
  if (!returning) return { status: method === "POST" ? 201 : 204 };
  const data = result.rows[0].data;
  const extra = {};
  if (prefer.includes("count=exact")) extra["content-range"] = `0-${Math.max(0, data.length - 1)}/${data.length}`;
  if ((headers.accept || "").includes("vnd.pgrst.object")) {
    if (data.length !== 1) return { status: 406, body: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${data.length} rows` } };
    return { status: method === "POST" ? 201 : 200, body: data[0], headers: extra };
  }
  return { status: method === "POST" ? 201 : 200, body: method === "HEAD" ? undefined : data, headers: extra };
}

export const extras = [];

const server = http.createServer(async (request, response) => {
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS",
    "access-control-expose-headers": "content-range",
  };
  if (request.method === "OPTIONS") {
    response.writeHead(204, cors);
    return response.end();
  }
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const raw = Buffer.concat(chunks);
  const url = new URL(request.url, PUBLIC_URL);
  const bearer = (request.headers.authorization || "").replace(/^Bearer /, "");
  let result;
  try {
    const json = () => (raw.length ? JSON.parse(raw.toString()) : {});
    if (url.pathname.startsWith("/auth/v1/")) result = await auth(request.method, url, json(), bearer);
    else if (url.pathname.startsWith("/rest/v1/")) result = await rest(request.method, url, json(), bearer, request.headers);
    else {
      for (const handler of extras) {
        result = await handler({ request, url, raw, bearer, as, db, PUBLIC_URL, sign, verify });
        if (result) break;
      }
      result ||= { status: 404, body: { message: "sem rota" } };
    }
  } catch (error) {
    console.log(request.method, url.pathname + url.search, "->", error.message);
    const status = /permission denied|row-level security/.test(error.message) ? 403 : /foreign key|duplicate key/.test(error.message) ? 409 : 400;
    result = { status, body: { code: error.code || "XX000", message: error.message, details: null, hint: null } };
  }
  if (process.env.FALSO_LOG) console.log(request.method, url.pathname + url.search, result.status || 200);
  const binary = Buffer.isBuffer(result.body);
  response.writeHead(result.status || 200, { ...cors, ...(result.body !== undefined && !binary && { "content-type": "application/json" }), ...result.headers });
  response.end(result.body === undefined ? undefined : binary ? result.body : JSON.stringify(result.body));
});

export function start() {
  return new Promise((resolve) => server.listen(PORT, "0.0.0.0", () => {
    console.log(`supabase falso em ${PORT}`);
    resolve();
  }));
}
export { db };
