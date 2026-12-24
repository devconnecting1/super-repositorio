// Local test double of Supabase (auth, REST and storage) on top of a real Postgres with RLS. Tests only.
import { createHmac, randomUUID } from "node:crypto";
import http from "node:http";
import pg from "pg";

const PORT = Number(process.env.FAKE_PORT ?? 54321);
const SECRET = "local-test-only";
const pool = new pg.Pool(
  process.env.FAKE_PG ? { connectionString: process.env.FAKE_PG } : { host: "/tmp", port: 54329, user: "postgres", database: "sigra" },
);
pg.types.setTypeParser(1700, Number); // numeric
pg.types.setTypeParser(1082, (v) => v); // date as text
pg.types.setTypeParser(20, Number);
const passwords = new Map();
const files = new Map();

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
function token(user) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ sub: user.id, email: user.email, role: "authenticated", aud: "authenticated",
    exp: Math.floor(Date.now() / 1000) + 3600, user_metadata: user.raw_user_meta_data, session_id: randomUUID() });
  return `${head}.${body}.${createHmac("sha256", SECRET).update(`${head}.${body}`).digest("base64url")}`;
}
function claimsOf(req) {
  const t = (req.headers.authorization ?? "").replace("Bearer ", "");
  const [h, b, s] = t.split(".");
  if (!s || createHmac("sha256", SECRET).update(`${h}.${b}`).digest("base64url") !== s) return null;
  return JSON.parse(Buffer.from(b, "base64url"));
}
const userJson = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, user_metadata: u.raw_user_meta_data, app_metadata: {}, created_at: new Date().toISOString() });
const session = (u) => ({ access_token: token(u), refresh_token: u.id, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: userJson(u) });

async function asUser(claims, fn) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${claims ? "authenticated" : "anon"}`);
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims ?? {})]);
    const result = await fn(c);
    await c.query("commit");
    return result;
  } catch (error) {
    await c.query("rollback");
    throw error;
  } finally {
    c.release();
  }
}

const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw Object.assign(new Error(`bad identifier ${name}`), { code: "PGRST100" });
  return `"${name}"`;
};

function where(params, values) {
  const out = [];
  for (const [key, raw] of params) {
    if (["select", "order", "limit", "offset", "columns", "on_conflict"].includes(key)) continue;
    let [op, ...rest] = raw.split(".");
    let not = false;
    if (op === "not") { not = true; [op, ...rest] = rest; }
    const val = rest.join(".");
    const col = ident(key);
    let cond;
    if (op === "is") cond = `${col} is ${val === "null" ? "null" : val === "true" ? "true" : "false"}`;
    else if (op === "in") { values.push(val.slice(1, -1).split(",").map((v) => v.replace(/^"|"$/g, ""))); cond = `${col}::text = any($${values.length})`; }
    else {
      const sym = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" }[op];
      if (!sym) throw Object.assign(new Error(`op ${op}`), { code: "PGRST100" });
      values.push(val);
      cond = `${col} ${sym} $${values.length}`;
    }
    out.push(not ? `not (${cond})` : cond);
  }
  return out.length ? ` where ${out.join(" and ")}` : "";
}

function selectList(table, select) {
  if (!select || select === "*") return "t.*";
  const parts = select.match(/[a-z_]+\([^)]*\)|[^,]+/g);
  return parts.map((p) => {
    const embed = p.match(/^([a-z_]+)\(([^)]*)\)$/);
    if (embed) {
      const [, rel, cols] = embed;
      const list = cols.split(",").map((c) => `'${c.trim()}', r.${ident(c.trim())}`).join(", ");
      const fk = rel === "companies" ? "company_id" : `${rel.replace(/s$/, "")}_id`;
      return `(select json_build_object(${list}) from public.${ident(rel)} r where r.id = t.${ident(fk)}) as ${ident(rel)}`;
    }
    return p.trim() === "*" ? "t.*" : `t.${ident(p.trim())}`;
  }).join(", ");
}

async function rest(req, url, body) {
  const table = url.pathname.split("/")[3];
  const claims = claimsOf(req);
  const params = url.searchParams;
  const values = [];
  const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  const returning = (req.headers.prefer ?? "").includes("return=representation");
  const rows = await asUser(claims, async (c) => {
    if (req.method === "GET" || req.method === "HEAD") {
      let sql = `select ${selectList(table, params.get("select"))} from public.${ident(table)} t${where(params, values)}`;
      const order = params.get("order");
      if (order) sql += ` order by ${order.split(",").map((o) => { const [col, dir, nulls] = o.split("."); return `${ident(col)} ${dir === "desc" ? "desc" : "asc"}${nulls === "nullslast" ? " nulls last" : ""}`; }).join(", ")}`;
      if (params.get("limit")) sql += ` limit ${Number(params.get("limit"))}`;
      return (await c.query(sql, values)).rows;
    }
    if (req.method === "POST") {
      const list = Array.isArray(body) ? body : [body];
      const out = [];
      for (const row of list) {
        const cols = Object.keys(row).filter((k) => row[k] !== undefined);
        const vals = cols.map((k) => row[k]);
        const sql = `insert into public.${ident(table)} (${cols.map(ident).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})${returning ? " returning *" : ""}`;
        out.push(...(await c.query(sql, vals)).rows);
      }
      return out;
    }
    if (req.method === "PATCH") {
      const cols = Object.keys(body);
      const vals = cols.map((k) => body[k]);
      values.push(...vals);
      const sql = `update public.${ident(table)} set ${cols.map((k, i) => `${ident(k)} = $${i + 1}`).join(", ")}${where(params, values)}${returning ? " returning *" : ""}`;
      return (await c.query(sql, values)).rows;
    }
    if (req.method === "DELETE") {
      const sql = `delete from public.${ident(table)}${where(params, values)}${returning ? " returning *" : ""}`;
      return (await c.query(sql, values)).rows;
    }
    throw new Error("method");
  });
  if (wantsObject) {
    if (rows.length !== 1) return [406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" }];
    return [200, rows[0]];
  }
  if (req.method === "GET" || req.method === "HEAD") return [200, rows];
  return [returning ? 200 : 204, returning ? rows : null];
}

// The browser sends a form with the file inside; keep the file's own bytes.
function filePart(contentType, raw) {
  const boundary = contentType.match(/boundary=([^;]+)/)?.[1];
  if (!boundary) return { data: raw, contentType };
  const text = raw.toString("latin1");
  for (const part of text.split(`--${boundary}`)) {
    const split = part.indexOf("\r\n\r\n");
    if (split < 0 || !/filename=/.test(part.slice(0, split))) continue;
    return {
      data: Buffer.from(part.slice(split + 4, -2), "latin1"),
      contentType: part.slice(0, split).match(/content-type: *([^\r]+)/i)?.[1] ?? "application/octet-stream",
    };
  }
  return { data: raw, contentType };
}

async function storage(req, url, body, raw) {
  const claims = claimsOf(req);
  const path = decodeURIComponent(url.pathname.replace("/storage/v1/", ""));
  let m;
  if ((m = path.match(/^object\/upload\/sign\/([^/]+)\/(.+)$/))) {
    const [, bucket, name] = m;
    if (req.method === "POST") {
      // RLS check: insert then roll back.
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query("set local role authenticated");
        await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims ?? {})]);
        await c.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]);
        await c.query("rollback");
      } catch (e) { await c.query("rollback"); return [403, { statusCode: "403", error: "Unauthorized", message: e.message }]; } finally { c.release(); }
      const tok = `${b64({ claims })}`;
      return [200, { url: `/object/upload/sign/${bucket}/${name}?token=${tok}` }];
    }
    if (req.method === "PUT") {
      const signed = JSON.parse(Buffer.from(url.searchParams.get("token"), "base64url")).claims;
      const { data, contentType } = filePart(req.headers["content-type"] ?? "application/octet-stream", raw);
      const size = data.length;
      await asUser(signed, (c) => c.query("insert into storage.objects (bucket_id, name, metadata) values ($1, $2, $3)", [bucket, name, { size, mimetype: contentType }]));
      files.set(`${bucket}/${name}`, data);
      return [200, { Key: `${bucket}/${name}`, Id: randomUUID() }];
    }
  }
  if ((m = path.match(/^object\/list\/([^/]+)$/)) && req.method === "POST") {
    const prefix = body.prefix ? `${body.prefix.replace(/\/$/, "")}/` : "";
    const rows = await asUser(claims, async (c) => (await c.query("select id, name, metadata, created_at from storage.objects where bucket_id = $1 and starts_with(name, $2) order by created_at desc", [m[1], prefix])).rows);
    return [200, rows.map((r) => ({ ...r, name: r.name.slice(prefix.length), updated_at: r.created_at }))];
  }
  if ((m = path.match(/^object\/sign\/([^/]+)\/(.+)$/)) && req.method === "POST") {
    const [, bucket, name] = m;
    const found = await asUser(claims, async (c) => (await c.query("select 1 from storage.objects where bucket_id = $1 and name = $2", [bucket, name])).rowCount);
    if (!found) return [400, { statusCode: "404", error: "not_found", message: "Object not found" }];
    return [200, { signedURL: `/object/sign/${bucket}/${name}?token=ok` }];
  }
  if ((m = path.match(/^object\/([^/]+)$/)) && req.method === "DELETE") {
    const deleted = await asUser(claims, async (c) => (await c.query("delete from storage.objects where bucket_id = $1 and name = any($2) returning name", [m[1], body.prefixes])).rows);
    for (const row of deleted) files.delete(`${m[1]}/${row.name}`);
    return [200, deleted];
  }
  if ((m = path.match(/^object\/sign\/([^/]+)\/(.+)$/)) && req.method === "GET") return [200, files.get(`${m[1]}/${m[2]}`) ?? ""];
  return [404, { message: `no storage route ${req.method} ${path}` }];
}

async function auth(req, url, body) {
  const path = url.pathname.replace("/auth/v1/", "");
  if (path === ".well-known/jwks.json") return [200, { keys: [] }];
  if (path === "signup") {
    const found = await pool.query("select 1 from auth.users where email = $1", [body.email]);
    if (found.rowCount) return [422, { code: 422, error_code: "user_already_exists", msg: "User already registered" }];
    const { rows } = await pool.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning *", [body.email, body.data ?? {}]);
    passwords.set(body.email, body.password);
    return [200, session(rows[0])];
  }
  if (path === "token") {
    const grant = url.searchParams.get("grant_type");
    const q = grant === "refresh_token" ? ["select * from auth.users where id = $1", [body.refresh_token]] : ["select * from auth.users where email = $1", [body.email]];
    const { rows } = await pool.query(...q);
    if (!rows[0] || (grant === "password" && passwords.get(body.email) !== body.password)) return [400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" }];
    return [200, session(rows[0])];
  }
  if (path === "user") {
    const claims = claimsOf(req);
    if (!claims) return [401, { code: 401, msg: "invalid token" }];
    if (req.method === "PUT") await pool.query("update auth.users set raw_user_meta_data = raw_user_meta_data || $2 where id = $1", [claims.sub, body.data ?? {}]);
    const { rows } = await pool.query("select * from auth.users where id = $1", [claims.sub]);
    return rows[0] ? [200, userJson(rows[0])] : [404, { msg: "not found" }];
  }
  if (path === "logout") return [204, null];
  return [404, { msg: `no auth route ${path}` }];
}

http.createServer(async (req, res) => {
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  if (req.method === "OPTIONS") { res.writeHead(204, { ...cors, "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*" }); return res.end(); }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks);
  const url = new URL(req.url, "http://fake");
  let body = null;
  try { body = raw.length ? JSON.parse(raw.toString()) : null; } catch { body = null; }
  let status, out;
  try {
    if (url.pathname.startsWith("/auth/v1/")) [status, out] = await auth(req, url, body ?? {});
    else if (url.pathname.startsWith("/rest/v1/")) [status, out] = await rest(req, url, body);
    else if (url.pathname.startsWith("/storage/v1/")) [status, out] = await storage(req, url, body ?? {}, raw);
    else [status, out] = [404, { message: "no route" }];
  } catch (error) {
    [status, out] = [error.code === "42501" ? 403 : 400, { code: error.code, message: error.message }];
    console.error(req.method, url.pathname, error.code, error.message);
  }
  if (process.env.FAKE_LOG) console.log(req.method, url.pathname + url.search, status);
  if (Buffer.isBuffer(out)) { res.writeHead(status, cors); return res.end(out); }
  res.writeHead(status, { ...cors, "content-type": "application/json" });
  res.end(out === null ? "" : JSON.stringify(out));
}).listen(PORT, process.env.FAKE_HOST ?? "127.0.0.1", () => console.log(`fake supabase on ${PORT}`));
