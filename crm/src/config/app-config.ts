import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "SIGRA",
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
  repository: "https://github.com/devconnecting1/super-repositorio/tree/main/crm",
  version: packageJson.version,
  copyright: `© ${currentYear}, SIGRA.`,
  meta: {
    title: "SIGRA: clientes e vendas",
    description: "SIGRA, Sistema Integrado de Gestão de Relacionamento e Atendimento, de Matheus Moraes.",
  },
};
