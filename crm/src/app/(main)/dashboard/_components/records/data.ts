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
  /** Só nos processos: o número no tribunal. */
  caseNumber?: string;
  /** Só nos processos: a vara ou o tribunal. */
  court?: string;
  /** Só nos prazos: o processo a que pertencem. */
  processId?: string;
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
    // Números e varas de mentira: a unidade "0000" não existe em tribunal nenhum.
    items: [
      {
        name: "Camila Rocha",
        detail: "Trabalhista · verbas rescisórias",
        status: "Em andamento",
        caseNumber: "0000148-22.2026.5.01.0000",
        court: "2ª Vara do Trabalho de Vila Serena",
      },
      {
        name: "Bruno Teixeira",
        detail: "Família · guarda compartilhada",
        status: "Aguardando decisão",
        caseNumber: "0000213-67.2026.8.19.0000",
        court: "1ª Vara de Família de Vila Serena",
      },
      {
        name: "Larissa Nogueira",
        detail: "Consumidor · cobrança indevida",
        status: "Em andamento",
        caseNumber: "0000305-41.2026.8.19.0000",
        court: "Juizado Especial Cível de Vila Serena",
      },
      {
        name: "Diego Farias",
        detail: "Previdenciário · aposentadoria",
        status: "Em andamento",
        caseNumber: "0000472-90.2026.4.02.0000",
        court: "3ª Vara Federal de Vila Serena",
      },
      {
        name: "Patrícia Lemos",
        detail: "Consumidor · atraso de entrega",
        status: "Encerrado",
        caseNumber: "0000086-15.2025.8.19.0000",
        court: "Juizado Especial Cível de Vila Serena",
      },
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
    // O processo é o da lista de exemplo acima, pela posição dele.
    items: [
      {
        name: "Contestação",
        detail: "Larissa Nogueira · consumidor",
        status: "A cumprir",
        dueInDays: 1,
        processId: "3",
      },
      {
        name: "Juntar documentos",
        detail: "Camila Rocha · trabalhista",
        status: "A cumprir",
        dueInDays: 0,
        processId: "1",
      },
      {
        name: "Enviar o rol de testemunhas",
        detail: "Camila Rocha · trabalhista",
        status: "A cumprir",
        dueInDays: 5,
        processId: "1",
      },
      { name: "Recurso", detail: "Bruno Teixeira · família", status: "A cumprir", dueInDays: 9, processId: "2" },
      {
        name: "Réplica",
        detail: "Diego Farias · previdenciário",
        status: "A cumprir",
        dueInDays: -1,
        processId: "4",
      },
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

/** Os andamentos dos processos de exemplo, há tantos dias. A chave é a posição do processo na lista. */
export const SAMPLE_NOTES: Record<string, { daysAgo: number; body: string }[]> = {
  "1": [
    { daysAgo: 2, body: "Audiência de conciliação marcada para o mês que vem." },
    { daysAgo: 12, body: "Reclamação trabalhista distribuída." },
    { daysAgo: 25, body: "Cliente entregou a carteira de trabalho e os contracheques." },
  ],
  "2": [
    { daysAgo: 6, body: "Concluso para decisão sobre a guarda provisória." },
    { daysAgo: 30, body: "Petição inicial protocolada." },
  ],
  "3": [
    { daysAgo: 3, body: "Citação recebida. Contestação em preparo." },
    { daysAgo: 20, body: "Ação distribuída no Juizado." },
  ],
  "4": [
    { daysAgo: 4, body: "Contestação do INSS juntada aos autos." },
    { daysAgo: 45, body: "Perícia médica realizada." },
  ],
  "5": [{ daysAgo: 40, body: "Sentença favorável ao cliente. Processo encerrado." }],
};

export function dueText(days: number): string {
  if (days < 0) return days === -1 ? "Venceu ontem" : `Venceu há ${-days} dias`;
  if (days === 0) return "Vence hoje";
  return days === 1 ? "Vence amanhã" : `Vence em ${days} dias`;
}

/** Os exemplos de um cadastro, com um número de lista no lugar do id do banco. */
export function sampleRecords(kind: RecordKind): RecordItem[] {
  return RECORDS[kind].items.map((item, index) => ({ ...item, id: String(index + 1) }));
}

/** O prazo em aberto mais próximo de um processo, para avisar na lista. */
export function nextDeadline(deadlines: RecordItem[], processId: string): number | undefined {
  const open = deadlines.flatMap((item) =>
    item.processId === processId && item.status !== "Cumprido" && item.dueInDays !== undefined ? [item.dueInDays] : [],
  );
  return open.length > 0 ? Math.min(...open) : undefined;
}

/** Os prazos em aberto primeiro, do mais antigo para o mais distante; depois os cumpridos, do mais recente. */
export function byDue(a: RecordItem, b: RecordItem) {
  const done = Number(a.status === "Cumprido") - Number(b.status === "Cumprido");
  if (done !== 0) return done;
  const days = (a.dueInDays ?? Number.MAX_SAFE_INTEGER) - (b.dueInDays ?? Number.MAX_SAFE_INTEGER);
  return a.status === "Cumprido" ? -days : days;
}
