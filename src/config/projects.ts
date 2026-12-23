export type Project = {
  title: string;
  description: string;
  href?: string;
  status?: string;
};

// A seção "Projetos" só aparece quando houver pelo menos um item aqui.
export const projects: Project[] = [];
