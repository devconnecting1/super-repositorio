export type CatalogKind = "cardapio" | "servicos" | "planos";

export interface CatalogItem {
  id: string;
  name: string;
  category: string;
  /** Tempo de preparo, duração ou período, conforme a tela. */
  detail: string;
  price: number;
  active: boolean;
}

interface CatalogConfig {
  title: string;
  description: string;
  /** Nome de um item: "item", "serviço" ou "plano". */
  noun: string;
  detailLabel: string;
  detailExample: string;
  on: string;
  off: string;
  /** Texto do botão que tira ou devolve o item. */
  turnOff: string;
  turnOn: string;
  categories: string[];
  items: [name: string, category: string, detail: string, price: number][];
}

export const CATALOGS: Record<CatalogKind, CatalogConfig> = {
  cardapio: {
    title: "Cardápio",
    description: "Preços e o que está disponível hoje.",
    noun: "item",
    detailLabel: "Preparo",
    detailExample: "20 min",
    on: "Disponível",
    off: "Em falta",
    turnOff: "Marcar em falta",
    turnOn: "Marcar disponível",
    categories: ["Pratos", "Bebidas", "Sobremesas"],
    items: [
      ["Prato feito do dia", "Pratos", "15 min", 28],
      ["Filé de frango grelhado", "Pratos", "25 min", 32],
      ["Feijoada de sábado", "Pratos", "20 min", 42],
      ["Marmita grande", "Pratos", "15 min", 24],
      ["Suco natural 500 ml", "Bebidas", "5 min", 10],
      ["Refrigerante lata", "Bebidas", "Na hora", 6],
      ["Pudim de leite", "Sobremesas", "Na hora", 9],
      ["Açaí 300 ml", "Sobremesas", "5 min", 15],
    ],
  },
  servicos: {
    title: "Serviços",
    description: "Preços, duração e o que está sendo oferecido.",
    noun: "serviço",
    detailLabel: "Duração",
    detailExample: "45 min",
    on: "Ativo",
    off: "Pausado",
    turnOff: "Pausar",
    turnOn: "Ativar",
    categories: ["Cabelo", "Barba", "Unhas"],
    items: [
      ["Corte feminino", "Cabelo", "45 min", 70],
      ["Corte masculino", "Cabelo", "30 min", 45],
      ["Coloração", "Cabelo", "2 h", 180],
      ["Escova", "Cabelo", "40 min", 60],
      ["Barba", "Barba", "25 min", 35],
      ["Corte e barba", "Barba", "50 min", 70],
      ["Manicure", "Unhas", "40 min", 35],
      ["Pedicure", "Unhas", "45 min", 40],
    ],
  },
  planos: {
    title: "Planos",
    description: "Valores e períodos dos planos oferecidos.",
    noun: "plano",
    detailLabel: "Período",
    detailExample: "1 mês",
    on: "Ativo",
    off: "Pausado",
    turnOff: "Pausar",
    turnOn: "Ativar",
    categories: ["Musculação", "Aulas", "Completo"],
    items: [
      ["Mensal", "Musculação", "1 mês", 110],
      ["Trimestral", "Musculação", "3 meses", 300],
      ["Semestral", "Musculação", "6 meses", 560],
      ["Anual", "Musculação", "12 meses", 990],
      ["Aulas coletivas", "Aulas", "1 mês", 90],
      ["Musculação e aulas", "Completo", "1 mês", 160],
    ],
  },
};

export function sampleItems(kind: CatalogKind): CatalogItem[] {
  return CATALOGS[kind].items.map(([name, category, detail, price], index) => ({
    id: String(index + 1),
    name,
    category,
    detail,
    price,
    active: true,
  }));
}
