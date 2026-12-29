// O que o painel do desenvolvedor recebe do banco (migração painel_do_desenvolvedor) e como cada coisa se chama.
// Só totais e dados de conta: o conteúdo dos cadastros e as chaves não saem do banco.

export interface DevOverview {
  accounts: number;
  accounts_7d: number;
  signed_in_7d: number;
  companies: number;
  subscribers: number;
  monthly_revenue: number;
  trials: number;
  late_invoices: number;
  open_errors: number;
  open_feedback: number;
  projects_stuck: number;
  database_bytes: number;
  storage_bytes: number;
  weeks: { start: string; total: number }[];
}

export interface DevAccount {
  id: string;
  name: string;
  email: string;
  company: string | null;
  role: "owner" | "member" | null;
  created_at: string;
  last_seen: string | null;
  confirmed: boolean;
  two_steps: boolean;
  sessions: number;
}

export interface DevCompany {
  id: string;
  name: string;
  segment: string;
  created_at: string;
  trial_ends_at: string | null;
  people: number;
  subscribed: boolean;
  plan: string | null;
  value: number | null;
  late: boolean;
  items: number;
  storage_bytes: number;
  ai: boolean;
  google: boolean;
  pix: boolean;
  own_project: boolean;
}

interface Total {
  count: number;
  value: number;
}

export interface DevRevenue {
  subscribers: number;
  monthly_revenue: number;
  plans: { plan: string; companies: number; value: number }[];
  paid_30d: Total;
  open: Total;
  late: Total;
  trials_active: number;
  trials_ending_7d: number;
  trials_expired: number;
  agreed: number;
}

export interface DevUsage {
  modules: { module: string; total: number; recent: number; companies: number }[];
  segments: { segment: string; companies: number }[];
  hidden: { url: string; companies: number }[];
}

export interface DevIntegrations {
  ai_companies: number;
  ai_apps: { name: string; total: number; active: number; last_used: string | null }[];
  ai_changes: { op: string; total: number }[];
  google: { service: string; total: number; broken: number }[];
  /** Empresas com a chave PIX cadastrada. */
  pix: number;
  capture_links: number;
  capture_30d: number;
}

export interface DevDatabase {
  version: string;
  database_bytes: number;
  tables: { name: string; rows: number; bytes: number }[];
  buckets: { name: string; public: boolean; objects: number; bytes: number }[];
  migrations: { version: string; name: string | null }[];
}

export interface DevSecurity {
  wrong_codes_24h: number;
  wrong_codes_7d: number;
  last_wrong_code: string | null;
  deleted_30d: number;
  deleted_total: number;
  unconfirmed: number;
  two_steps: number;
  sessions_24h: number;
  open_invites: number;
}

/** Cada empresa cliente com o que usa de cada limite do plano (migração uso_e_limites). */
export interface DevLimitCompany {
  id: string;
  name: string;
  created_at: string;
  trial_ends_at: string | null;
  subscribed: boolean;
  plan: string | null;
  own_project: boolean;
  people: number;
  seats: number | null;
  storage_used: number;
  storage_total: number | null;
  most_photos: number;
  photo_limit: number | null;
  videos: number;
  video_allowed: boolean;
}

export interface DevLimits {
  database_bytes: number;
  storage_bytes: number;
  companies: DevLimitCompany[];
}

/** O que o servidor do SIGRA aguenta. Fica no banco (server_limits) e é trocado em Limites. */
export interface ServerLimits {
  name: string;
  database_mb: number;
  storage_gb: number;
  egress_gb: number;
}

/** O plano grátis do Supabase: vale enquanto o banco não tiver a tabela. */
export const DEFAULT_SERVER_LIMITS: ServerLimits = {
  name: "Supabase grátis",
  database_mb: 500,
  storage_gb: 1,
  egress_gb: 5,
};

export interface DevPanels {
  dev_overview: DevOverview;
  dev_accounts: DevAccount[];
  dev_companies: DevCompany[];
  dev_revenue: DevRevenue;
  dev_usage: DevUsage;
  dev_integrations: DevIntegrations;
  dev_database: DevDatabase;
  dev_security: DevSecurity;
  dev_limits: DevLimits;
}

export const MODULE_NAMES: Record<string, string> = {
  clientes: "Clientes, alunos e pacientes",
  anotacoes: "Anotações nas fichas",
  cobrancas: "Cobranças",
  cardapio: "Itens de cardápio",
  servicos: "Serviços",
  planos: "Planos que as empresas vendem",
  pedidos: "Pedidos",
  orcamentos: "Orçamentos",
  ordens: "Ordens de serviço",
  chamados: "Chamados",
  atendimentos: "Atendimentos",
  visitas: "Visitas",
  matriculas: "Matrículas",
  turmas: "Turmas",
  processos: "Processos",
  prazos: "Prazos",
  imoveis: "Imóveis",
  contratos: "Contratos",
  tarefas: "Tarefas",
  fotos: "Fotos de imóveis",
  emails: "E-mails enviados",
};

export const AI_OPERATIONS: Record<string, string> = { criar: "Criar", alterar: "Alterar", excluir: "Excluir" };

export const GOOGLE_SERVICES: Record<string, string> = { agenda: "Google Agenda", gmail: "Gmail" };
