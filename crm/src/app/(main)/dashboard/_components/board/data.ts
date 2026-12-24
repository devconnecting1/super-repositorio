import { SAMPLE_NAMES } from "@/data/sample-names";

export type BoardKind = "pedidos" | "orcamentos" | "ordens" | "chamados";

export interface Ticket {
  id: string;
  number: number;
  person: string;
  description: string;
  value: number;
  stage: number;
  createdAt?: string;
}

interface BoardConfig {
  title: string;
  description: string;
  /** "pedido", "orçamento"... */
  noun: string;
  article: "Novo" | "Nova";
  stages: string[];
  /** Posição, em stages, do que deu certo. */
  done: number;
  examples: [description: string, value: number][];
}

export const BOARDS: Record<BoardKind, BoardConfig> = {
  pedidos: {
    title: "Pedidos",
    description: "O caminho de cada pedido, da chegada à entrega.",
    noun: "pedido",
    article: "Novo",
    stages: ["Novo", "Preparando", "A caminho", "Entregue"],
    done: 3,
    examples: [
      ["2 pratos feitos e 1 suco", 66],
      ["Marmita grande", 24],
      ["Feijoada para 2", 84],
      ["Filé de frango e refrigerante", 38],
    ],
  },
  orcamentos: {
    title: "Orçamentos",
    description: "O que falta enviar e o que o cliente já respondeu.",
    noun: "orçamento",
    article: "Novo",
    stages: ["A preparar", "Enviado", "Aprovado", "Recusado"],
    done: 2,
    examples: [
      ["Revisão completa", 650],
      ["Troca de tela", 280],
      ["Freios dianteiros", 420],
      ["Formatação e backup", 160],
    ],
  },
  ordens: {
    title: "Ordens de serviço",
    description: "O que está esperando, em serviço e pronto para entregar.",
    noun: "ordem",
    article: "Nova",
    stages: ["Aguardando", "Em serviço", "Pronta", "Entregue"],
    done: 3,
    examples: [
      ["Troca de óleo, hatch 2018", 180],
      ["Revisão, sedã 2020", 650],
      ["Embreagem, picape 2016", 1200],
      ["Carburador, moto 160", 220],
    ],
  },
  chamados: {
    title: "Chamados",
    description: "Cada chamado, da abertura até a solução.",
    noun: "chamado",
    article: "Novo",
    stages: ["Aberto", "Em análise", "Em reparo", "Resolvido"],
    done: 3,
    examples: [
      ["Notebook não liga", 320],
      ["Impressora sem imprimir", 150],
      ["Celular com tela quebrada", 280],
      ["Computador lento", 120],
    ],
  },
};

export function sampleTickets(kind: BoardKind): Ticket[] {
  const { examples, stages } = BOARDS[kind];
  return Array.from({ length: 7 }, (_, index) => {
    const [description, value] = examples[index % examples.length];
    return {
      id: String(index + 1),
      number: 1001 + index,
      person: SAMPLE_NAMES[index],
      description,
      value,
      stage: index % stages.length,
    };
  }).reverse();
}
