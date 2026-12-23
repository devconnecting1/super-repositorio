import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "CRM",
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
  repository: "https://github.com/devconnecting1/super-repositorio/tree/main/crm",
  version: packageJson.version,
  copyright: `© ${currentYear}, CRM.`,
  meta: {
    title: "CRM: clientes e vendas",
    description: "CRM de Matheus Moraes para acompanhar leads, oportunidades, tarefas e faturas.",
  },
};
