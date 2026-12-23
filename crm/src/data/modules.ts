import {
  BookOpen,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileSignature,
  FileText,
  Gavel,
  Headset,
  House,
  type LucideIcon,
  MapPin,
  NotebookPen,
  Package,
  ReceiptText,
  Scissors,
  ShoppingBasket,
  SquareCheck,
  TrendingUp,
  UsersRound,
  UtensilsCrossed,
  Wallet,
  Wrench,
} from "lucide-react";

export interface Module {
  icon: LucideIcon;
  /** Sem endereço, a tela ainda não foi montada e aparece como "Em breve". */
  url?: string;
}

/** Cada nome de módulo usado nos ramos, com a tela do painel que o atende. */
export const MODULES: Record<string, Module> = {
  Clientes: { icon: UsersRound, url: "/dashboard/clientes" },
  Alunos: { icon: UsersRound, url: "/dashboard/clientes" },
  Pacientes: { icon: UsersRound, url: "/dashboard/clientes" },
  Interessados: { icon: UsersRound, url: "/dashboard/clientes" },
  Cobranças: { icon: Wallet, url: "/dashboard/cobrancas" },
  Mensalidades: { icon: Wallet, url: "/dashboard/cobrancas" },
  Honorários: { icon: Wallet, url: "/dashboard/cobrancas" },
  Cardápio: { icon: UtensilsCrossed, url: "/dashboard/cardapio" },
  Serviços: { icon: Scissors, url: "/dashboard/servicos" },
  Planos: { icon: CreditCard, url: "/dashboard/planos" },
  Pedidos: { icon: ShoppingBasket, url: "/dashboard/pedidos" },
  Orçamentos: { icon: FileText, url: "/dashboard/orcamentos" },
  "Ordens de serviço": { icon: Wrench, url: "/dashboard/ordens" },
  Chamados: { icon: Headset, url: "/dashboard/chamados" },
  Atendimentos: { icon: CalendarCheck, url: "/dashboard/atendimentos" },
  Visitas: { icon: MapPin, url: "/dashboard/visitas" },
  Matrículas: { icon: NotebookPen, url: "/dashboard/matriculas" },
  Turmas: { icon: BookOpen, url: "/dashboard/turmas" },
  Processos: { icon: Gavel, url: "/dashboard/processos" },
  Prazos: { icon: CalendarClock, url: "/dashboard/prazos" },
  Imóveis: { icon: House, url: "/dashboard/imoveis" },
  Contratos: { icon: FileSignature, url: "/dashboard/contratos" },
  Vendas: { icon: TrendingUp, url: "/dashboard/crm" },
  Produtos: { icon: Package, url: "/dashboard/products" },
  Caixa: { icon: ReceiptText, url: "/dashboard/pos" },
  Agenda: { icon: CalendarClock, url: "/dashboard/calendar" },
  Tarefas: { icon: SquareCheck, url: "/dashboard/tasks" },
  Aulas: { icon: ClipboardList, url: "/dashboard/academy" },
};
