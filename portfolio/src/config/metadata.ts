import type { Metadata, Viewport } from "next";

// A Vercel informa o domínio de produção no momento do build.
const productionHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "Matheus Moraes",
  title: "Matheus Moraes | Serviços de TI e IA",
  socialImageAlt: "Tecnologia e IA no dia a dia, com o monograma MM em azul.",
  description:
    "Serviços de TI e IA no Brasil: implantação de software, suporte mensal, ensino de IA e suporte técnico de computador.",
  url: productionHost ? `https://${productionHost}` : "https://host-matheus-moraes.vercel.app",
  language: "pt-BR",
  locale: "pt_BR",
  themeColor: "#fafafa",
};

export const socialImageSize = { width: 1200, height: 630 };

export const siteMetadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: site.title,
    description: site.description,
    locale: site.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    images: [{ url: "/opengraph-image", alt: site.socialImageAlt }],
  },
  robots: {
    "max-image-preview": "large",
  },
} satisfies Metadata;

export const siteViewport: Viewport = {
  themeColor: site.themeColor,
  colorScheme: "light",
};

export const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${site.url}/#person`,
      name: site.name,
      url: site.url,
      description: site.description,
      jobTitle: "Serviços de TI e IA",
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: site.language,
      author: { "@id": `${site.url}/#person` },
    },
  ],
};
