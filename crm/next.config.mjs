// Só um "sim ou não" vai para o navegador: se o envio pelo Gmail tem as chaves no servidor. É o que decide
// se o E-mail aparece para o cliente. Nenhuma chave vai junto. Depois de mudar as variáveis, publique de novo.
const googleReady = [
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.SIGRA_COFRE_KEY,
  process.env.SUPABASE_SECRET_KEY,
].every(Boolean);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // SIGRA_RELEASE: o commit publicado, para saber em qual versão um erro aconteceu.
  env: { SIGRA_GOOGLE: googleReady ? "1" : "", SIGRA_RELEASE: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) },
  reactCompiler: true,
  // O SIGRA lê as migrações para montar o banco do projeto de cada cliente novo.
  outputFileTracingIncludes: {
    "/api/stripe/webhook": ["./supabase/migrations/**"],
    "/dashboard/admin/assinaturas": ["./supabase/migrations/**"],
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  async redirects() {
    return [
      {
        source: "/sobre",
        destination: "/",
        permanent: false,
      },
      {
        source: "/dashboard",
        destination: "/dashboard/default",
        permanent: false,
      },
      // As telas do administrador passaram para dentro do painel: os endereços antigos continuam valendo.
      {
        source: "/admin/:screen(erros|feedback|assinaturas|lucro)",
        destination: "/dashboard/admin/:screen",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
