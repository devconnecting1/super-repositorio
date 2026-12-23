import type { BoardState, Column, TaskOwnerProfile, TaskTeam } from "./types";

export const columns = [
  { id: "ideas", title: "Ideias" },
  { id: "planned", title: "Planejado" },
  { id: "building", title: "Em construção" },
  { id: "qa", title: "Testes" },
  { id: "shipped", title: "Entregue" },
] as const satisfies readonly Column[];

export const columnIds = columns.map((column) => column.id);

export const tagTones: Record<TaskTeam, string> = {
  "Back-end": "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  Dados: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Design: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300",
  Documentação: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  Financeiro: "bg-teal-500/10 text-teal-700 dark:text-teal-300",
  Plataforma: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  Produto: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  Testes: "bg-red-500/10 text-red-700 dark:text-red-300",
  Segurança: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
};

const taskOwners = {
  matheus: {
    name: "Matheus Moraes",
    tone: "[&_[data-slot=avatar-fallback]]:bg-zinc-100 [&_[data-slot=avatar-fallback]]:text-zinc-700 after:border-zinc-200 dark:[&_[data-slot=avatar-fallback]]:bg-zinc-500/15 dark:[&_[data-slot=avatar-fallback]]:text-zinc-300 dark:after:border-zinc-500/20",
  },
  enzo: {
    name: "Enzo Barros",
    tone: "[&_[data-slot=avatar-fallback]]:bg-lime-100 [&_[data-slot=avatar-fallback]]:text-lime-700 after:border-lime-200 dark:[&_[data-slot=avatar-fallback]]:bg-lime-500/15 dark:[&_[data-slot=avatar-fallback]]:text-lime-300 dark:after:border-lime-500/20",
  },
  helena: {
    name: "Helena Reis",
    tone: "[&_[data-slot=avatar-fallback]]:bg-indigo-100 [&_[data-slot=avatar-fallback]]:text-indigo-700 after:border-indigo-200 dark:[&_[data-slot=avatar-fallback]]:bg-indigo-500/15 dark:[&_[data-slot=avatar-fallback]]:text-indigo-300 dark:after:border-indigo-500/20",
  },
  rodrigo: {
    name: "Rodrigo Ito",
    tone: "[&_[data-slot=avatar-fallback]]:bg-fuchsia-100 [&_[data-slot=avatar-fallback]]:text-fuchsia-700 after:border-fuchsia-200 dark:[&_[data-slot=avatar-fallback]]:bg-fuchsia-500/15 dark:[&_[data-slot=avatar-fallback]]:text-fuchsia-300 dark:after:border-fuchsia-500/20",
  },
  nina: {
    name: "Nina Barreto",
    tone: "[&_[data-slot=avatar-fallback]]:bg-violet-100 [&_[data-slot=avatar-fallback]]:text-violet-700 after:border-violet-200 dark:[&_[data-slot=avatar-fallback]]:bg-violet-500/15 dark:[&_[data-slot=avatar-fallback]]:text-violet-300 dark:after:border-violet-500/20",
  },
  vitor: {
    name: "Vitor Menezes",
    tone: "[&_[data-slot=avatar-fallback]]:bg-pink-100 [&_[data-slot=avatar-fallback]]:text-pink-700 after:border-pink-200 dark:[&_[data-slot=avatar-fallback]]:bg-pink-500/15 dark:[&_[data-slot=avatar-fallback]]:text-pink-300 dark:after:border-pink-500/20",
  },
  clara: {
    name: "Clara Figueiredo",
    tone: "[&_[data-slot=avatar-fallback]]:bg-sky-100 [&_[data-slot=avatar-fallback]]:text-sky-700 after:border-sky-200 dark:[&_[data-slot=avatar-fallback]]:bg-sky-500/15 dark:[&_[data-slot=avatar-fallback]]:text-sky-300 dark:after:border-sky-500/20",
  },
} satisfies Record<string, TaskOwnerProfile>;

export const initialBoard: BoardState = {
  ideas: [
    {
      id: "tender-workflow-map",
      title: "Mapa do fluxo de licitação",
      description: "Modelar licitação, proposta vencedora, ordem de serviço, alocação, salários e documentos.",
      priority: "Alta",
      dueDate: "14 jun.",
      progress: 10,
      owner: taskOwners.matheus,
      team: "Produto",
      insights: [
        { label: "Comentários", count: 7 },
        { label: "Documentos", count: 3 },
      ],
    },
    {
      id: "license-strategy-research",
      title: "Pesquisa de licenças",
      description: "Comparar MVP privado, núcleo aberto, GPL, AGPL e módulos comerciais.",
      priority: "Média",
      dueDate: "16 jun.",
      progress: 20,
      owner: taskOwners.vitor,
      team: "Financeiro",
      insights: [
        { label: "Anexos", count: 2 },
        { label: "Comentários", count: 5 },
      ],
    },
    {
      id: "backup-restore-plan",
      title: "Plano de backup e restauração",
      description: "Definir backup, restauração e recuperação de documentos exportados no banco local.",
      priority: "Média",
      dueDate: "18 jun.",
      progress: 15,
      owner: taskOwners.helena,
      team: "Plataforma",
      insights: [
        { label: "Anexos", count: 1 },
        { label: "Comentários", count: 4 },
      ],
    },
    {
      id: "work-order-allocation-model",
      title: "Modelo de alocação por ordem de serviço",
      description: "Desenhar como as ordens de serviço se ligam à alocação de pessoas e aos meses de salário.",
      priority: "Média",
      dueDate: "19 jun.",
      progress: 5,
      owner: taskOwners.rodrigo,
      team: "Produto",
      insights: [
        { label: "Comentários", count: 3 },
        { label: "Documentos", count: 1 },
      ],
    },
    {
      id: "future-sync-notes",
      title: "Notas sobre sincronização futura",
      description:
        "Registrar as premissas de sincronização local antes de escolher o banco e o armazenamento em nuvem.",
      priority: "Baixa",
      dueDate: "21 jun.",
      progress: 0,
      owner: taskOwners.matheus,
      team: "Plataforma",
      insights: [{ label: "Comentários", count: 2 }],
    },
  ],
  planned: [
    {
      id: "electron-app-shell",
      title: "Estrutura do app Electron",
      description: "Criar o app de computador com React, Tailwind e shadcn/ui.",
      priority: "Alta",
      dueDate: "20 jun.",
      progress: 25,
      owner: taskOwners.matheus,
      team: "Plataforma",
      insights: [
        { label: "Anexos", count: 4 },
        { label: "Comentários", count: 9 },
        { label: "Documentos", count: 2 },
      ],
    },
    {
      id: "secure-preload-api",
      title: "API segura de preload",
      description: "Expor métodos seguros para importações, registros, PDFs e backups.",
      priority: "Alta",
      dueDate: "22 jun.",
      progress: 20,
      owner: taskOwners.nina,
      team: "Back-end",
      insights: [
        { label: "Anexos", count: 2 },
        { label: "Comentários", count: 6 },
        { label: "Documentos", count: 1 },
      ],
    },
    {
      id: "party-employee-records",
      title: "Cadastro de partes e pessoas",
      description: "Criar registros locais de clientes, contratados, funcionários e identificadores.",
      priority: "Média",
      dueDate: "24 jun.",
      progress: 15,
      owner: taskOwners.rodrigo,
      team: "Produto",
      insights: [
        { label: "Comentários", count: 5 },
        { label: "Documentos", count: 2 },
      ],
    },
    {
      id: "generated-documents-index",
      title: "Índice de documentos gerados",
      description: "Planejar filtros de PDFs por parte, mês de salário, pessoa e lote de importação.",
      priority: "Média",
      dueDate: "25 jun.",
      progress: 10,
      owner: taskOwners.helena,
      team: "Documentação",
      insights: [
        { label: "Anexos", count: 2 },
        { label: "Comentários", count: 4 },
      ],
    },
  ],
  building: [
    {
      id: "sqlite-drizzle-schema",
      title: "Modelo SQLite com Drizzle",
      description: "Modelar partes, pessoas, licitações, ordens de serviço, salários e documentos.",
      priority: "Alta",
      dueDate: "26 jun.",
      progress: 65,
      owner: taskOwners.matheus,
      team: "Dados",
      insights: [
        { label: "Anexos", count: 5 },
        { label: "Comentários", count: 11 },
        { label: "Documentos", count: 4 },
      ],
    },
    {
      id: "salary-excel-import",
      title: "Importar planilha de salários",
      description: "Ler planilhas com SheetJS e guardar os lotes importados localmente.",
      priority: "Alta",
      dueDate: "28 jun.",
      progress: 45,
      owner: taskOwners.enzo,
      team: "Dados",
      insights: [
        { label: "Anexos", count: 3 },
        { label: "Comentários", count: 8 },
        { label: "Documentos", count: 2 },
      ],
    },
    {
      id: "column-mapping-builder",
      title: "Mapeamento de colunas",
      description: "Ligar colunas do Excel aos campos de salário com modelos reutilizáveis.",
      priority: "Média",
      dueDate: "1 jul.",
      progress: 30,
      owner: taskOwners.clara,
      team: "Design",
      insights: [
        { label: "Comentários", count: 6 },
        { label: "Documentos", count: 2 },
      ],
    },
  ],
  qa: [
    {
      id: "salary-row-validation",
      title: "Validação das linhas de salário",
      description: "Apontar matrículas faltando, valores inválidos, linhas repetidas e campos sem ligação.",
      priority: "Alta",
      dueDate: "4 jul.",
      progress: 75,
      owner: taskOwners.nina,
      team: "Testes",
      insights: [
        { label: "Anexos", count: 4 },
        { label: "Comentários", count: 10 },
      ],
    },
    {
      id: "payslip-preview",
      title: "Prévia do contracheque",
      description: "Ver os contracheques antes de exportar os PDFs em lote.",
      priority: "Média",
      dueDate: "6 jul.",
      progress: 60,
      owner: taskOwners.enzo,
      team: "Financeiro",
      insights: [
        { label: "Anexos", count: 3 },
        { label: "Comentários", count: 7 },
        { label: "Documentos", count: 3 },
      ],
    },
  ],
  shipped: [
    {
      id: "architecture-rule",
      title: "Regra de arquitetura definida",
      description: "A interface cuida só da tela; preload, IPC, serviços e banco ficam separados.",
      priority: "Alta",
      dueDate: "8 jun.",
      progress: 100,
      owner: taskOwners.matheus,
      team: "Back-end",
      insights: [
        { label: "Comentários", count: 6 },
        { label: "Documentos", count: 3 },
      ],
    },
    {
      id: "private-mvp-scope",
      title: "Escopo do MVP privado",
      description: "Começar com código fechado e rever o núcleo aberto depois de validar o fluxo.",
      priority: "Média",
      dueDate: "10 jun.",
      progress: 100,
      owner: taskOwners.vitor,
      team: "Financeiro",
      insights: [
        { label: "Anexos", count: 2 },
        { label: "Comentários", count: 4 },
      ],
    },
    {
      id: "mvp-module-priorities",
      title: "Prioridades do MVP",
      description: "O contracheque vem primeiro, mas o modelo de dados já comporta as licitações.",
      priority: "Média",
      dueDate: "12 jun.",
      progress: 100,
      owner: taskOwners.rodrigo,
      team: "Financeiro",
      insights: [
        { label: "Comentários", count: 5 },
        { label: "Documentos", count: 2 },
      ],
    },
  ],
};
