import {
  Briefcase,
  Building2,
  Dumbbell,
  GraduationCap,
  Laptop,
  type LucideIcon,
  Scale,
  Scissors,
  Stethoscope,
  Store,
  Terminal,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";

export type SegmentId =
  | "loja"
  | "escola"
  | "advocacia"
  | "imobiliaria"
  | "clinica"
  | "salao"
  | "restaurante"
  | "academia"
  | "oficina"
  | "assistencia"
  | "outro"
  /** Só a conta de quem cuida do SIGRA: o servidor grava, nenhuma tela pública mostra. */
  | "desenvolvedor";
export type PriorityId = "vender" | "atender" | "agendar" | "cobrar";

export interface Priority {
  id: PriorityId;
  name: string;
  hint: string;
  firstView: string;
}

export interface Channel {
  id: string;
  name: string;
}

const PRIORITIES: Priority[] = [
  { id: "vender", name: "Vender mais", hint: "Acompanhar cada oportunidade", firstView: "Funil de vendas" },
  { id: "atender", name: "Atender melhor", hint: "Não deixar conversa sem resposta", firstView: "Conversas" },
  { id: "agendar", name: "Organizar a agenda", hint: "Horários, visitas e retornos", firstView: "Agenda" },
  { id: "cobrar", name: "Cobrar em dia", hint: "Ver o que vence e o que atrasou", firstView: "Cobranças" },
];

/** WhatsApp, Instagram, indicação e site valem para todo segmento; os do meio são de cada um. */
function channels(...own: Channel[]): Channel[] {
  return [
    { id: "whatsapp", name: "WhatsApp" },
    { id: "instagram", name: "Instagram" },
    { id: "indicacao", name: "Indicação" },
    ...own,
    { id: "site", name: "Site ou Google" },
  ];
}

export interface Segment {
  id: SegmentId;
  name: string;
  hint: string;
  icon: LucideIcon;
  contact: string;
  menu: string[];
  /** Nome do funil de vendas neste segmento, quando não é "Funil de vendas". */
  funnel?: string;
  /** Módulos além dos principais e dos comuns a todo segmento. */
  extras: string[];
  stages: string[];
  channels: Channel[];
  /** Só o que muda em relação às prioridades comuns. */
  priorities?: Partial<Record<PriorityId, Partial<Omit<Priority, "id">>>>;
  /** Fora das telas públicas e sem os módulos comuns (agenda, tarefas, finanças). */
  internal?: boolean;
}

/**
 * Cada conta usa um segmento: o dono escolhe uma vez, e quem troca depois é o SIGRA, a pedido pelo WhatsApp.
 * "Outro" é o que a conta tem antes de escolher. O banco cobra a mesma regra (migração planos_por_recurso).
 */
export const isSegmentFixed = (segment: SegmentId) => segment !== "outro";
export const SEGMENT_FIXED = "Cada conta usa um segmento. Para trocar, fale pelo WhatsApp.";

export const SEGMENTS: Segment[] = [
  {
    id: "loja",
    name: "Loja",
    hint: "Clientes e vendas",
    icon: Store,
    contact: "cliente",
    menu: ["Início", "Clientes", "Vendas", "Produtos", "Caixa"],
    extras: ["Loja virtual", "Análises", "Fatura", "E-mail"],
    stages: ["Interessado", "Orçamento", "Pedido", "Pago"],
    channels: channels({ id: "balcao", name: "Balcão ou loja física" }, { id: "marketplaces", name: "Marketplaces" }),
  },
  {
    id: "escola",
    name: "Escola",
    hint: "Cursos, turmas e matrículas",
    icon: GraduationCap,
    contact: "aluno",
    menu: ["Início", "Alunos", "Matrículas", "Turmas", "Mensalidades"],
    funnel: "Funil de matrículas",
    extras: ["Aulas", "Arquivos", "E-mail"],
    stages: ["Interessado", "Visita", "Matrícula", "Ativo"],
    channels: channels({ id: "visita", name: "Visita à escola" }, { id: "eventos", name: "Eventos" }),
    priorities: {
      vender: {
        name: "Matricular mais",
        hint: "Acompanhar cada interessado até a matrícula",
        firstView: "Funil de matrículas",
      },
      cobrar: { name: "Cobrar mensalidades", hint: "Ver quem está em dia e quem atrasou", firstView: "Mensalidades" },
    },
  },
  {
    id: "advocacia",
    name: "Advocacia",
    hint: "Consultas, processos e prazos",
    icon: Scale,
    contact: "cliente",
    menu: ["Início", "Clientes", "Processos", "Prazos", "Honorários"],
    funnel: "Funil de consultas",
    extras: ["Kanban", "Arquivos", "Fatura", "E-mail"],
    stages: ["Consulta", "Proposta", "Contrato", "Em andamento"],
    channels: channels({ id: "escritorio", name: "Escritório" }),
    priorities: {
      vender: {
        name: "Conseguir mais consultas",
        hint: "Acompanhar cada contato até o contrato",
        firstView: "Funil de consultas",
      },
      agendar: { name: "Não perder prazos", hint: "Prazos, audiências e retornos", firstView: "Prazos" },
      cobrar: { name: "Cobrar honorários", firstView: "Honorários" },
    },
  },
  {
    id: "imobiliaria",
    name: "Imobiliária",
    hint: "Imóveis, visitas e contratos",
    icon: Building2,
    contact: "interessado",
    menu: ["Início", "Interessados", "Imóveis", "Visitas", "Contratos"],
    funnel: "Funil de negócios",
    extras: ["Arquivos", "Análises", "E-mail"],
    stages: ["Interesse", "Visita", "Proposta", "Contrato"],
    channels: channels({ id: "portais", name: "Portais de imóveis" }),
    priorities: {
      vender: {
        name: "Fechar mais negócios",
        hint: "Acompanhar cada interessado até o contrato",
        firstView: "Funil de negócios",
      },
      agendar: { name: "Organizar visitas", hint: "Horários, imóveis e retornos", firstView: "Visitas" },
    },
  },
  {
    id: "clinica",
    name: "Clínica",
    hint: "Pacientes, agenda e atendimentos",
    icon: Stethoscope,
    contact: "paciente",
    menu: ["Início", "Pacientes", "Agenda", "Atendimentos", "Cobranças"],
    extras: ["Caixa", "Arquivos", "E-mail"],
    stages: ["Interessado", "Agendado", "Atendido", "Retorno"],
    channels: channels({ id: "convenios", name: "Convênios" }),
    priorities: {
      agendar: { name: "Reduzir faltas", hint: "Confirmar horários e lembrar o paciente" },
    },
  },
  {
    id: "salao",
    name: "Salão e barbearia",
    hint: "Horários e serviços",
    icon: Scissors,
    contact: "cliente",
    menu: ["Início", "Clientes", "Agenda", "Serviços", "Caixa"],
    extras: ["Produtos"],
    stages: ["Novo", "Agendado", "Atendido", "Fidelizado"],
    channels: channels({ id: "porta", name: "Passou na porta" }),
    priorities: {
      agendar: { name: "Preencher a agenda", hint: "Horários livres, retornos e lembretes" },
    },
  },
  {
    id: "restaurante",
    name: "Restaurante",
    hint: "Pedidos e cardápio",
    icon: UtensilsCrossed,
    contact: "cliente",
    menu: ["Início", "Clientes", "Pedidos", "Cardápio", "Caixa"],
    extras: ["Produtos"],
    stages: ["Novo", "Pedido", "Atendido", "Voltou"],
    channels: channels({ id: "delivery", name: "Apps de delivery" }, { id: "balcao", name: "Balcão ou salão" }),
    priorities: {
      cobrar: { name: "Controlar o fiado", hint: "Ver quem deve e quanto", firstView: "Fiado" },
    },
  },
  {
    id: "academia",
    name: "Academia",
    hint: "Alunos, planos e mensalidades",
    icon: Dumbbell,
    contact: "aluno",
    menu: ["Início", "Alunos", "Planos", "Aulas", "Mensalidades"],
    funnel: "Funil de matrículas",
    extras: ["Caixa", "Produtos", "E-mail"],
    stages: ["Interessado", "Aula experimental", "Matrícula", "Ativo"],
    channels: channels({ id: "wellhub", name: "Wellhub" }, { id: "totalpass", name: "TotalPass" }),
    priorities: {
      vender: {
        name: "Matricular mais",
        hint: "Acompanhar cada interessado até a matrícula",
        firstView: "Funil de matrículas",
      },
      atender: { name: "Não perder alunos", hint: "Ver quem parou de vir", firstView: "Alunos ausentes" },
      cobrar: { name: "Cobrar mensalidades", firstView: "Mensalidades" },
    },
  },
  {
    id: "oficina",
    name: "Oficina",
    hint: "Orçamentos e ordens de serviço",
    icon: Wrench,
    contact: "cliente",
    menu: ["Início", "Clientes", "Orçamentos", "Ordens de serviço", "Caixa"],
    extras: ["Produtos", "Kanban", "Fatura", "E-mail"],
    stages: ["Orçamento", "Aprovado", "Em serviço", "Entregue"],
    channels: channels({ id: "seguradora", name: "Seguradora" }, { id: "porta", name: "Passou na porta" }),
    priorities: {
      vender: {
        name: "Fechar mais orçamentos",
        hint: "Acompanhar cada orçamento até a resposta",
        firstView: "Orçamentos",
      },
    },
  },
  {
    id: "assistencia",
    name: "Assistência técnica",
    hint: "Chamados, orçamentos e reparos",
    icon: Laptop,
    contact: "cliente",
    menu: ["Início", "Clientes", "Chamados", "Orçamentos", "Cobranças"],
    extras: ["Produtos", "Kanban", "Fatura", "E-mail"],
    stages: ["Chamado", "Orçamento", "Em reparo", "Entregue"],
    channels: channels({ id: "balcao", name: "Balcão" }, { id: "contrato", name: "Contrato de manutenção" }),
    priorities: {
      vender: {
        name: "Fechar mais orçamentos",
        hint: "Acompanhar cada orçamento até a resposta",
        firstView: "Orçamentos",
      },
      agendar: { name: "Organizar chamados", hint: "Prazos de reparo e entregas", firstView: "Chamados" },
    },
  },
  {
    id: "outro",
    name: "Outro",
    hint: "Serviços e outros negócios",
    icon: Briefcase,
    contact: "cliente",
    menu: ["Início", "Clientes", "Vendas", "Tarefas", "Cobranças"],
    extras: ["Kanban", "Fatura", "Arquivos", "E-mail", "Produtividade"],
    stages: ["Novo", "Em conversa", "Proposta", "Fechado"],
    channels: channels({ id: "balcao", name: "Balcão ou loja física" }),
  },
  {
    id: "desenvolvedor",
    name: "Desenvolvedor",
    hint: "O SIGRA por dentro",
    icon: Terminal,
    contact: "cliente",
    internal: true,
    menu: [
      "Início",
      "Contas",
      "Empresas",
      "Receita",
      "Limites",
      "Uso do SIGRA",
      "Integrações e IA",
      "Banco",
      "Sistema",
    ],
    extras: ["Erros", "Feedback", "Quem pagou", "Lucro"],
    stages: ["Novo", "Em conversa", "Proposta", "Fechado"],
    channels: channels({ id: "balcao", name: "Balcão ou loja física" }),
  },
];

/** O que aparece nas telas de cadastro, preços e apresentação. */
export const PUBLIC_SEGMENTS = SEGMENTS.filter((segment) => !segment.internal);

export const DEVELOPER_SEGMENT: SegmentId = "desenvolvedor";

export type BusinessSegmentId = Exclude<SegmentId, "desenvolvedor">;

/** O segmento do desenvolvedor não tem exemplos próprios: onde um exemplo é pedido, valem os de "Outro". */
export function withDeveloper<T>(map: Record<BusinessSegmentId, T>): Record<SegmentId, T> {
  return { ...map, desenvolvedor: map.outro };
}

export const TEAM_SIZES = [
  { id: "so-eu", name: "Só eu" },
  { id: "ate-5", name: "De 2 a 5" },
  { id: "ate-20", name: "De 6 a 20" },
  { id: "mais-de-20", name: "Mais de 20" },
];

export const CONTACT_STATUSES = ["Novo", "Contatado", "Qualificado", "Não qualificado"] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface Answers {
  segment: SegmentId | null;
  teamSize: string | null;
  priority: PriorityId | null;
  channels: string[];
}

/** Módulos que o tamanho da equipe acrescenta aos do segmento. */
export function teamModules(teamSize: string | null): string[] {
  if (teamSize === "ate-5") return ["Usuários"];
  if (teamSize === "ate-20" || teamSize === "mais-de-20") return ["Usuários", "Papéis", "RH"];
  return [];
}

export function segmentPriorities(segment: Segment): Priority[] {
  return PRIORITIES.map((priority) => ({ ...priority, ...segment.priorities?.[priority.id] }));
}

export function findSegment(id: SegmentId | null): Segment {
  return SEGMENTS.find((segment) => segment.id === id) ?? PUBLIC_SEGMENTS[PUBLIC_SEGMENTS.length - 1];
}
