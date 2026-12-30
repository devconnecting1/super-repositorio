import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "SIGRA",
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
  whatsapp: "https://wa.me/5521974699723",
  version: packageJson.version,
  copyright: `© ${currentYear}, SIGRA.`,
  meta: {
    title: "SIGRA: clientes e vendas",
    description: "SIGRA, Sinergia entre Inteligência e Gente, com Resultados e Automação, de Matheus Moraes.",
  },
};
