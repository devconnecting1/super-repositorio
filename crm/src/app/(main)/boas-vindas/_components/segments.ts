import { Briefcase, Building2, GraduationCap, type LucideIcon, Scale, Store } from "lucide-react";

export type SegmentId = "loja" | "escola" | "advocacia" | "imobiliaria" | "outro";
export type PriorityId = "vender" | "atender" | "agendar" | "cobrar";

export interface Segment {
  id: SegmentId;
  name: string;
  hint: string;
  icon: LucideIcon;
  contact: string;
  menu: string[];
  stages: string[];
}

export const SEGMENTS: Segment[] = [
  {
    id: "loja",
    name: "Loja",
    hint: "Balcão, pedidos e estoque",
    icon: Store,
    contact: "cliente",
    menu: ["Início", "Clientes", "Vendas", "Produtos", "Caixa"],
    stages: ["Interessado", "Orçamento", "Pedido", "Pago"],
  },
  {
    id: "escola",
    name: "Escola",
    hint: "Cursos, turmas e matrículas",
    icon: GraduationCap,
    contact: "aluno",
    menu: ["Início", "Alunos", "Matrículas", "Turmas", "Mensalidades"],
    stages: ["Interessado", "Visita", "Matrícula", "Ativo"],
  },
  {
    id: "advocacia",
    name: "Advocacia",
    hint: "Consultas, processos e prazos",
    icon: Scale,
    contact: "cliente",
    menu: ["Início", "Clientes", "Processos", "Prazos", "Honorários"],
    stages: ["Consulta", "Proposta", "Contrato", "Em andamento"],
  },
  {
    id: "imobiliaria",
    name: "Imobiliária",
    hint: "Imóveis, visitas e contratos",
    icon: Building2,
    contact: "interessado",
    menu: ["Início", "Interessados", "Imóveis", "Visitas", "Contratos"],
    stages: ["Interesse", "Visita", "Proposta", "Contrato"],
  },
  {
    id: "outro",
    name: "Outro",
    hint: "Serviços e outros negócios",
    icon: Briefcase,
    contact: "cliente",
    menu: ["Início", "Clientes", "Vendas", "Tarefas", "Cobranças"],
    stages: ["Novo", "Em conversa", "Proposta", "Fechado"],
  },
];

export const TEAM_SIZES = [
  { id: "so-eu", name: "Só eu" },
  { id: "ate-5", name: "De 2 a 5" },
  { id: "ate-20", name: "De 6 a 20" },
  { id: "mais-de-20", name: "Mais de 20" },
];

export const PRIORITIES: { id: PriorityId; name: string; hint: string; firstView: string }[] = [
  { id: "vender", name: "Vender mais", hint: "Acompanhar cada oportunidade", firstView: "Funil de vendas" },
  { id: "atender", name: "Atender melhor", hint: "Não deixar conversa sem resposta", firstView: "Conversas" },
  { id: "agendar", name: "Organizar a agenda", hint: "Horários, visitas e retornos", firstView: "Agenda" },
  { id: "cobrar", name: "Cobrar em dia", hint: "Ver o que vence e o que atrasou", firstView: "Cobranças" },
];

export const CHANNELS = [
  { id: "whatsapp", name: "WhatsApp" },
  { id: "instagram", name: "Instagram" },
  { id: "indicacao", name: "Indicação" },
  { id: "balcao", name: "Balcão ou loja física" },
  { id: "site", name: "Site ou Google" },
];

export const CONTACT_STATUSES = ["Novo", "Contatado", "Qualificado", "Não qualificado"] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface Answers {
  segment: SegmentId | null;
  teamSize: string | null;
  priority: PriorityId | null;
  channels: string[];
}

export function findSegment(id: SegmentId | null): Segment {
  return SEGMENTS.find((segment) => segment.id === id) ?? SEGMENTS[SEGMENTS.length - 1];
}
