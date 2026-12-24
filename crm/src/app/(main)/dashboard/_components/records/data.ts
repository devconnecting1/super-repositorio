export type RecordKind = "matriculas" | "turmas" | "processos" | "prazos" | "imoveis" | "contratos";

export type Deal = "venda" | "aluguel";

export const DEALS: { id: Deal; name: string }[] = [
  { id: "venda", name: "Venda" },
  { id: "aluguel", name: "Aluguel por mês" },
];

export interface RecordItem {
  id: string;
  name: string;
  detail: string;
  status: string;
  value?: number;
  /** Só em imóveis e contratos. */
  deal?: Deal;
  /** "2026-01-31", só nos prazos. */
  due?: string;
  createdAt?: string;
  /** Só nos prazos: dias até vencer; negativo quando já venceu. */
  dueInDays?: number;
}

interface RecordConfig {
  title: string;
  description: string;
  /** "matrícula", "turma"... */
  noun: string;
  article: "Novo" | "Nova";
  nameLabel: string;
  detailLabel: string;
  valueLabel?: string;
  hasDue?: boolean;
  hasDeal?: boolean;
  statuses: string[];
  items: Omit<RecordItem, "id">[];
}

export const RECORDS: Record<RecordKind, RecordConfig> = {
  matriculas: {
    title: "Matrículas",
    description: "Quem está matriculado e o que ainda falta.",
    noun: "matrícula",
    article: "Nova",
    nameLabel: "Aluno",
    detailLabel: "Turma",
    valueLabel: "Mensalidade (R$)",
    statuses: ["Aguardando documentos", "Confirmada", "Cancelada"],
    items: [
      { name: "Camila Rocha", detail: "Inglês básico A", status: "Confirmada", value: 260 },
      { name: "Bruno Teixeira", detail: "Informática para iniciantes", status: "Aguardando documentos", value: 220 },
      { name: "Larissa Nogueira", detail: "Violão, turma da noite", status: "Confirmada", value: 240 },
      { name: "Diego Farias", detail: "Reforço de matemática", status: "Aguardando documentos", value: 200 },
      { name: "Patrícia Lemos", detail: "Inglês básico A", status: "Cancelada", value: 260 },
    ],
  },
  turmas: {
    title: "Turmas",
    description: "Horários, professor e alunos de cada turma.",
    noun: "turma",
    article: "Nova",
    nameLabel: "Nome da turma",
    detailLabel: "Horário, professor e alunos",
    statuses: ["Aberta", "Lotada", "Encerrada"],
    items: [
      { name: "Inglês básico A", detail: "Seg e qua, 19h · Prof. Marina Duarte · 12 de 15 alunos", status: "Aberta" },
      {
        name: "Informática para iniciantes",
        detail: "Ter e qui, 14h · Prof. André Sales · 10 de 10 alunos",
        status: "Lotada",
      },
      { name: "Violão, turma da noite", detail: "Sex, 20h · Prof. Renato Guedes · 6 de 8 alunos", status: "Aberta" },
      { name: "Reforço de matemática", detail: "Sáb, 9h · Prof. Elisa Barreto · 9 de 12 alunos", status: "Aberta" },
    ],
  },
  processos: {
    title: "Processos",
    description: "Em que pé está cada processo.",
    noun: "processo",
    article: "Novo",
    nameLabel: "Cliente",
    detailLabel: "Área e assunto",
    statuses: ["Em andamento", "Aguardando decisão", "Encerrado"],
    items: [
      { name: "Camila Rocha", detail: "Trabalhista · verbas rescisórias", status: "Em andamento" },
      { name: "Bruno Teixeira", detail: "Família · guarda compartilhada", status: "Aguardando decisão" },
      { name: "Larissa Nogueira", detail: "Consumidor · cobrança indevida", status: "Em andamento" },
      { name: "Diego Farias", detail: "Previdenciário · aposentadoria", status: "Em andamento" },
      { name: "Patrícia Lemos", detail: "Consumidor · atraso de entrega", status: "Encerrado" },
    ],
  },
  prazos: {
    title: "Prazos",
    description: "O que precisa ser entregue e até quando.",
    noun: "prazo",
    article: "Novo",
    nameLabel: "O que fazer",
    detailLabel: "Cliente e processo",
    hasDue: true,
    statuses: ["A cumprir", "Cumprido"],
    items: [
      { name: "Contestação", detail: "Larissa Nogueira · consumidor", status: "A cumprir", dueInDays: 1 },
      { name: "Juntar documentos", detail: "Camila Rocha · trabalhista", status: "A cumprir", dueInDays: 4 },
      { name: "Recurso", detail: "Bruno Teixeira · família", status: "A cumprir", dueInDays: 9 },
      { name: "Réplica", detail: "Diego Farias · previdenciário", status: "A cumprir", dueInDays: -1 },
      { name: "Petição inicial", detail: "Rafael Moreira · trabalhista", status: "Cumprido", dueInDays: -8 },
    ],
  },
  imoveis: {
    title: "Imóveis",
    description: "A carteira de imóveis, com preço e situação.",
    noun: "imóvel",
    article: "Novo",
    nameLabel: "Imóvel",
    detailLabel: "Bairro e detalhes",
    valueLabel: "Preço ou aluguel (R$)",
    hasDeal: true,
    statuses: ["Disponível", "Reservado", "Alugado", "Vendido"],
    items: [
      {
        name: "Apartamento de 2 quartos",
        detail: "Vila Serena · venda",
        status: "Disponível",
        value: 285000,
        deal: "venda",
      },
      {
        name: "Casa com quintal",
        detail: "Jardim das Acácias · aluguel por mês",
        status: "Disponível",
        value: 1800,
        deal: "aluguel",
      },
      { name: "Sala comercial", detail: "Centro · aluguel por mês", status: "Reservado", value: 1400, deal: "aluguel" },
      {
        name: "Kitnet mobiliada",
        detail: "Parque das Águas · aluguel por mês",
        status: "Alugado",
        value: 900,
        deal: "aluguel",
      },
      {
        name: "Terreno de 200 m²",
        detail: "Jardim das Acácias · venda",
        status: "Vendido",
        value: 95000,
        deal: "venda",
      },
    ],
  },
  contratos: {
    title: "Contratos",
    description: "Contratos em assinatura, ativos e encerrados.",
    noun: "contrato",
    article: "Novo",
    nameLabel: "Cliente",
    detailLabel: "Imóvel",
    valueLabel: "Valor (R$)",
    hasDeal: true,
    statuses: ["Em assinatura", "Ativo", "Encerrado"],
    items: [
      {
        name: "Diego Farias",
        detail: "Kitnet mobiliada · aluguel por mês",
        status: "Ativo",
        value: 900,
        deal: "aluguel",
      },
      {
        name: "Juliana Castro",
        detail: "Sala comercial · aluguel por mês",
        status: "Em assinatura",
        value: 1400,
        deal: "aluguel",
      },
      {
        name: "Thiago Barbosa",
        detail: "Terreno de 200 m² · compra e venda",
        status: "Encerrado",
        value: 95000,
        deal: "venda",
      },
      {
        name: "Aline Siqueira",
        detail: "Casa com quintal · aluguel por mês",
        status: "Em assinatura",
        value: 1800,
        deal: "aluguel",
      },
      {
        name: "Rafael Moreira",
        detail: "Apartamento no Parque das Águas · compra e venda",
        status: "Encerrado",
        value: 240000,
        deal: "venda",
      },
      {
        name: "Camila Rocha",
        detail: "Sobrado na Vila Serena · aluguel por mês",
        status: "Ativo",
        value: 2200,
        deal: "aluguel",
      },
    ],
  },
};

export function dueText(days: number): string {
  if (days < 0) return days === -1 ? "Venceu ontem" : `Venceu há ${-days} dias`;
  if (days === 0) return "Vence hoje";
  return days === 1 ? "Vence amanhã" : `Vence em ${days} dias`;
}
