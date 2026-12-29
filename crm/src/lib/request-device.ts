import { isIP } from "node:net";

/** O navegador e o IP de quem fez o pedido. A Vercel preenche o x-forwarded-for com o endereço de quem chamou. */
export function requestDevice(headers: Headers) {
  const address = headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  return { agent: (headers.get("user-agent") ?? "").slice(0, 400), ip: isIP(address) ? address : null };
}
