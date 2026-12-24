export interface CompanyFile {
  /** Caminho no armazenamento: "empresa/código.nome". */
  path: string;
  name: string;
  size: number;
  createdAt: string;
}
