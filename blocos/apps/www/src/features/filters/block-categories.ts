export const blockCategories = [
  { value: "all", label: "Todos" },
  { value: "kpi", label: "KPIs" },
  { value: "charts", label: "Gráficos" },
  { value: "forms", label: "Formulários" },
  { value: "tables", label: "Tabelas" },
  { value: "lists", label: "Listas" },
  { value: "navigation", label: "Navegação" },
] as const;

export type CategoryFilter = (typeof blockCategories)[number]["value"];
export type BlockCategory = Exclude<CategoryFilter, "all">;
