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
    href: "https://blocos-five.vercel.app",
  },
];
