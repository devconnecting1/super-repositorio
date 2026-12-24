export const componentGroups = [
  { value: "acoes", label: "Ações" },
  { value: "formularios", label: "Formulários" },
  { value: "dados", label: "Dados" },
  { value: "avisos", label: "Avisos" },
  { value: "camadas", label: "Janelas" },
  { value: "navegacao", label: "Navegação" },
] as const;

export type ComponentGroup = (typeof componentGroups)[number]["value"];
