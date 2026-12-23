// Visão de administrador sem banco de dados: o código vem da variável de ambiente
// SIGRA_ADMIN_CODE, criada na Vercel. Sem ela, essa visão fica fechada.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "sigra-admin";

function adminCode() {
  return process.env.SIGRA_ADMIN_CODE?.trim() || null;
}

/** Compara sem entregar, pelo tempo de resposta, quanto do valor estava certo. */
export function sameSecret(a: string, b: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function isAdminConfigured() {
  return adminCode() !== null;
}

export function isAdminCode(input: string) {
  const code = adminCode();
  return code !== null && sameSecret(input.trim(), code);
}

/** O que vai no cookie: assinado com o código, então trocar o código derruba quem entrou. */
export function adminToken() {
  const code = adminCode();
  return code === null ? null : createHmac("sha256", code).update("sigra-admin-v1").digest("hex");
}

export function isAdminToken(value: string | undefined) {
  const token = adminToken();
  return token !== null && value !== undefined && sameSecret(value, token);
}
