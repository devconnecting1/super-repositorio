export type Project = {
  title: string;
  description: string;
  href?: string;
  status?: string;
};

// A seção "Projetos" só aparece quando houver pelo menos um item aqui.
export const projects: Project[] = [
  {
    title: "Blocos",
    description:
      "23 blocos de interface em português para React, Tailwind CSS e shadcn/ui, com prévia, instalação e código.",
    href: "https://host-blocos.vercel.app",
  },
  {
    title: "SIGRA",
    description:
      "CRM em português com funil de vendas, finanças, agenda e caixa, feito com Next.js e shadcn/ui. Demonstração com dados de exemplo.",
    href: "https://host-sigra.vercel.app",
  },
  {
    title: "Abztract",
    description:
      "Gerador de formas abstratas em português, com 45 famílias de desenhos para ajustar e baixar em SVG ou PNG.",
    href: "https://host-abztract.vercel.app",
  },
];
