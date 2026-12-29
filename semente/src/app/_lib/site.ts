import { FAMILY_COUNT } from "./families";

// A Vercel informa o domínio de produção no momento do build. O projeto ainda responde pelo endereço antigo, que
// redireciona, por isso o endereço público é escrito aqui.
const productionHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = {
  name: "Semente",
  url: productionHost ? "https://host-semente.vercel.app/" : "http://localhost:3000/",
  title: "Semente: gerador de formas geométricas em SVG",
  description: `Crie formas abstratas a partir de uma semente. Explore ${FAMILY_COUNT} famílias de formas, ajuste a geometria e exporte em SVG ou PNG.`,
  author: "Matheus Moraes",
  authorUrl: "https://host-matheus-moraes.vercel.app",
  whatsappUrl: "https://wa.me/5521974699723",
} as const;
