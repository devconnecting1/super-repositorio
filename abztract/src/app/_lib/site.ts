import { FAMILY_COUNT } from "./families";

// A Vercel informa o domínio de produção no momento do build.
const productionHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = {
  name: "Abztract",
  url: productionHost ? `https://${productionHost}/` : "http://localhost:3000/",
  title: "Abztract: gerador de formas geométricas em SVG",
  description: `Crie formas abstratas a partir de uma semente. Explore ${FAMILY_COUNT} famílias de formas, ajuste a geometria e exporte em SVG ou PNG.`,
  author: "Matheus Moraes",
  authorUrl: "https://host-matheus-moraes.vercel.app",
  whatsappUrl: "https://wa.me/5521974699723",
} as const;
