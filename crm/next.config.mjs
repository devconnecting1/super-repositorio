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
  env: { SIGRA_GOOGLE: googleReady ? "1" : "" },
  reactCompiler: true,
  // O SIGRA lê as migrações para montar o banco do projeto de cada cliente novo.
  outputFileTracingIncludes: {
    "/api/asaas/webhook": ["./supabase/migrations/**"],
    "/admin/assinaturas": ["./supabase/migrations/**"],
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
    ];
  },
};

export default nextConfig;
