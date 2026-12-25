// Telas que só abrem para quem entrou, e para onde voltar depois do login.

export const LOGIN_PATH = "/auth/v2/login";
/** Tela que pede o link para criar uma senha nova. */
export const FORGOT_PASSWORD_PATH = "/auth/v2/recuperar-senha";
/** Tela aberta pelo link do e-mail. Este endereço precisa estar liberado no painel do Supabase. */
export const NEW_PASSWORD_PATH = "/auth/v2/nova-senha";
/** Nome do parâmetro, na tela de login, com o endereço que a pessoa queria abrir. */
export const RETURN_PARAM = "para";

const PROTECTED = /^\/(dashboard|mail|chat|boas-vindas|oauth)(\/|$)/;

export function isProtectedPath(pathname: string) {
  return PROTECTED.test(pathname);
}

/** Aceita só o endereço de uma tela do painel deste site. Qualquer outro é ignorado, para ninguém ser levado para fora. */
export function safeReturnPath(value: string | null | undefined) {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  const base = "https://sigra.invalid";
  const url = new URL(value, base);
  if (url.origin !== base || !isProtectedPath(url.pathname)) return null;
  return `${url.pathname}${url.search}`;
}
