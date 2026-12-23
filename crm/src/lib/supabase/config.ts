// Sem estas duas variáveis o SIGRA funciona só como demonstração, com dados fictícios.
// A chave publicável é feita para ser pública: quem protege os dados são as regras do banco (RLS).

/** Marca quem pediu para não continuar conectado: os cookies de acesso somem ao fechar o navegador. */
export const SHORT_SESSION_COOKIE = "sigra-curta";

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  // PRÉVIA: sem banco.
  return url && key && process.env.SIGRA_PREVIA_COM_BANCO ? { url, key } : null;
}

/** Os cookies de acesso do Supabase começam com "sb-". Sem eles, ninguém entrou. */
export function hasAuthCookie(cookies: { name: string }[]) {
  return cookies.some((cookie) => cookie.name.startsWith("sb-"));
}

/** Tira o prazo do cookie quando a pessoa não pediu para continuar conectada. */
export function sessionOptions<T extends { maxAge?: number; expires?: Date }>(
  options: T,
  value: string,
  shortSession: boolean,
): T {
  // Valor vazio é o cookie sendo apagado: o prazo dele precisa ficar.
  if (!shortSession || !value) return options;
  return { ...options, maxAge: undefined, expires: undefined };
}
