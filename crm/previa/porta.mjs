// Porta da prévia: /entrar-previa abre a conta fictícia sem senha; o resto vai para o Next.
import { createHmac } from "node:crypto";
import http from "node:http";

const ref = new URL(process.env.SUPABASE_URL).hostname.split(".")[0];
const name = `sb-${ref}-auth-token`;

http
  .createServer(async (req, res) => {
    if (req.url === "/entrar-previa") {
      const r = await fetch("http://127.0.0.1:54321/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        body: JSON.stringify({ refresh_token: "00000000-0000-4000-8000-000000000001" }),
      });
      const value = `base64-${Buffer.from(JSON.stringify(await r.json())).toString("base64url")}`;
      const chunks =
        value.length > 3180 ? value.match(/.{1,3180}/g).map((c, i) => `${name}.${i}=${c}`) : [`${name}=${value}`];
      // Código de administrador só desta prévia, sorteado pelo preview.sh; ninguém o digita.
      const admin = createHmac("sha256", process.env.SIGRA_ADMIN_CODE).update("sigra-admin-v1").digest("hex");
      const extra = ["sigra-ramo=imobiliaria", `sigra-admin=${admin}`, "sigra-visao=admin"];
      const cookies = [...chunks, ...extra].map((c) => `${c}; Path=/; SameSite=Lax; Secure`);
      res.writeHead(302, { location: "/dashboard/default", "set-cookie": cookies });
      return res.end();
    }
    const headers = { ...req.headers, "x-forwarded-host": req.headers.host, "x-forwarded-proto": "https" };
    const up = http.request({ host: "127.0.0.1", port: 3001, path: req.url, method: req.method, headers }, (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    up.on("error", () => {
      res.writeHead(502);
      res.end();
    });
    req.pipe(up);
  })
  .listen(3000, "0.0.0.0");
