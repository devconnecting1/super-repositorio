import type { ChartConfig } from "@/components/ui/chart";

export const leadsChartData = [
  { date: "1-5", newLeads: 120, disqualified: 40 },
  { date: "6-10", newLeads: 95, disqualified: 30 },
  { date: "11-15", newLeads: 60, disqualified: 22 },
  { date: "16-20", newLeads: 100, disqualified: 35 },
  { date: "21-25", newLeads: 150, disqualified: 70 },
  { date: "26-30", newLeads: 110, disqualified: 60 },
];

export const leadsChartConfig = {
  newLeads: {
    label: "Leads novos",
    color: "var(--chart-1)",
  },
  disqualified: {
    label: "Desqualificados",
    color: "var(--chart-3)",
  },
  background: {
    color: "var(--primary)",
  },
} as ChartConfig;

export const proposalsChartData = [
  { date: "1-5", proposalsSent: 9 },
  { date: "6-10", proposalsSent: 16 },
  { date: "11-15", proposalsSent: 6 },
  { date: "16-20", proposalsSent: 18 },
  { date: "21-25", proposalsSent: 11 },
  { date: "26-30", proposalsSent: 14 },
];

export const proposalsChartConfig = {
  proposalsSent: {
    label: "Propostas enviadas",
    color: "var(--chart-1)",
  },
} as ChartConfig;

export const revenueChartData = [
  { month: "Jul 2024", revenue: 6700 },
  { month: "Ago 2024", revenue: 7100 },
  { month: "Set 2024", revenue: 6850 },
  { month: "Out 2024", revenue: 7500 },
  { month: "Nov 2024", revenue: 8000 },
  { month: "Dez 2024", revenue: 8300 },
  { month: "Jan 2025", revenue: 7900 },
  { month: "Fev 2025", revenue: 8400 },
  { month: "Mar 2025", revenue: 8950 },
  { month: "Abr 2025", revenue: 9700 },
  { month: "Mai 2025", revenue: 11200 },
  { month: "Jun 2025", revenue: 9500 },
];

export const revenueChartConfig = {
  revenue: {
    label: "Receita",
    color: "var(--chart-1)",
  },
} as ChartConfig;

export const leadsBySourceChartData = [
  { source: "website", leads: 170, fill: "var(--color-website)" },
  { source: "referral", leads: 105, fill: "var(--color-referral)" },
  { source: "social", leads: 90, fill: "var(--color-social)" },
  { source: "cold", leads: 62, fill: "var(--color-cold)" },
  { source: "other", leads: 48, fill: "var(--color-other)" },
];

export const leadsBySourceChartConfig = {
  leads: {
    label: "Leads",
  },
  website: {
    label: "Site",
    color: "var(--chart-1)",
  },
  referral: {
    label: "Indicação",
    color: "var(--chart-2)",
  },
  social: {
    label: "Redes sociais",
    color: "var(--chart-3)",
  },
  cold: {
    label: "Contato ativo",
    color: "var(--chart-4)",
  },
  other: {
    label: "Outros",
    color: "var(--chart-5)",
  },
} as ChartConfig;

export const projectRevenueChartData = [
  { name: "Criação de MVP", actual: 82000, target: 90000 },
  { name: "Consultoria", actual: 48000, target: 65000 },
  { name: "Sites em Framer", actual: 34000, target: 45000 },
  { name: "Suporte DevOps", actual: 77000, target: 90000 },
  { name: "Treinamento de IA", actual: 68000, target: 80000 },
  { name: "Lançamento de produto", actual: 52000, target: 70000 },
].map((row) => ({
  ...row,
  remaining: Math.max(0, row.target - row.actual),
}));

export const projectRevenueChartConfig = {
  actual: {
    label: "Realizado",
    color: "var(--chart-1)",
  },
  remaining: {
    label: "Restante",
    color: "var(--chart-2)",
  },
  label: {
    color: "var(--primary-foreground)",
  },
} as ChartConfig;

export const salesPipelineChartData = [
  { stage: "Leads", value: 680, fill: "var(--chart-1)" },
  { stage: "Qualificado", value: 480, fill: "var(--chart-2)" },
  { stage: "Proposta enviada", value: 210, fill: "var(--chart-3)" },
  { stage: "Negociação", value: 120, fill: "var(--chart-4)" },
  { stage: "Ganhos", value: 45, fill: "var(--chart-5)" },
];

export const salesPipelineChartConfig = {
  value: {
    label: "Leads",
    color: "var(--chart-1)",
  },
  stage: {
    label: "Etapa",
  },
} as ChartConfig;

export const regionSalesData = [
  {
    region: "Sudeste",
    sales: 37800,
    percentage: 31,
    growth: "-3,2%",
    isPositive: false,
  },
  {
    region: "Sul",
    sales: 40100,
    percentage: 34,
    growth: "+9,4%",
    isPositive: true,
  },
  {
    region: "Nordeste",
    sales: 30950,
    percentage: 26,
    growth: "+12,8%",
    isPositive: true,
  },
  {
    region: "Centro-Oeste",
    sales: 12200,
    percentage: 7,
    growth: "-1,7%",
    isPositive: false,
  },
  {
    region: "Norte",
    sales: 2450,
    percentage: 2,
    growth: "+6,0%",
    isPositive: true,
  },
];

export const actionItems = [
  {
    id: 1,
    title: "Enviar documentos iniciais",
    desc: "Mandar os documentos de entrada e o cronograma",
    due: "Vence hoje",
    priority: "Alta",
    priorityColor: "bg-red-100 text-red-700",
    checked: false,
  },
  {
    id: 2,
    title: "Ligação de demonstração do MVP",
    desc: "Marcar reunião por vídeo com o cliente",
    due: "Vence amanhã",
    priority: "Média",
    priorityColor: "bg-yellow-100 text-yellow-700",
    checked: true,
  },
  {
    id: 3,
    title: "Atualizar estudo de caso",
    desc: "Incluir o último projeto de IA",
    due: "Vence nesta semana",
    priority: "Baixa",
    priorityColor: "bg-green-100 text-green-700",
    checked: false,
  },
];

export const recentLeadsData = [
  {
    id: "L-1012",
    name: "Guilherme Ramos",
    company: "Vértice Cloud",
    status: "Qualificado",
    source: "Site",
    lastActivity: "há 30 min",
  },
  {
    id: "L-1018",
    name: "Nícolas Azevedo",
    company: "Correio Zero",
    status: "Qualificado",
    source: "Site",
    lastActivity: "há 35 min",
  },
  {
    id: "L-1005",
    name: "Sara Jardim",
    company: "Pincel Temas",
    status: "Negociação",
    source: "Site",
    lastActivity: "há 1 h",
  },
  {
    id: "L-1001",
    name: "Sandra Dantas",
    company: "Componentes Araçá",
    status: "Qualificado",
    source: "Site",
    lastActivity: "há 2 h",
  },
  {
    id: "L-1003",
    name: "Samuel Antunes",
    company: "Aurora IA",
    status: "Proposta enviada",
    source: "Redes sociais",
    lastActivity: "há 4 h",
  },
  {
    id: "L-1008",
    name: "Michel Andrade",
    company: "Temas Guará",
    status: "Contatado",
    source: "Redes sociais",
    lastActivity: "há 5 h",
  },
  {
    id: "L-1016",
    name: "Selma Viana",
    company: "Anima Interfaces",
    status: "Proposta enviada",
    source: "Indicação",
    lastActivity: "há 7 h",
  },
  {
    id: "L-1007",
    name: "Matheus Moraes",
    company: "Estúdio Ipê",
    status: "Ganhos",
    source: "Site",
    lastActivity: "há 6 h",
  },
  {
    id: "L-1011",
    name: "Sebastião Rios",
    company: "Medula Comércio",
    status: "Proposta enviada",
    source: "Indicação",
    lastActivity: "há 10 h",
  },
  {
    id: "L-1014",
    name: "Frederico Sales",
    company: "Astrolábio Web",
    status: "Contatado",
    source: "Redes sociais",
    lastActivity: "há 12 h",
  },
  {
    id: "L-1010",
    name: "Pedro Reis",
    company: "Agenda Livre",
    status: "Novo",
    source: "Outros",
    lastActivity: "há 8 h",
  },
  {
    id: "L-1002",
    name: "Amanda Martins",
    company: "AM",
    status: "Contatado",
    source: "Indicação",
    lastActivity: "há 1 d",
  },
  {
    id: "L-1015",
    name: "Tobias Leme",
    company: "Kit Interface ",
    status: "Negociação",
    source: "Outros",
    lastActivity: "há 2 d",
  },
  {
    id: "L-1006",
    name: "Davi Hassan",
    company: "Blocos Reagentes",
    status: "Qualificado",
    source: "Indicação",
    lastActivity: "há 2 d",
  },
  {
    id: "L-1004",
    name: "Érica",
    company: "Alinha UI",
    status: "Novo",
    source: "Contato ativo",
    lastActivity: "há 3 d",
  },
];
