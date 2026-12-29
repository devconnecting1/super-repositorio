import {
  Banknote,
  Bitcoin,
  Bug,
  Calendar,
  ChartBar,
  ChartLine,
  CheckSquare,
  ContactRound,
  CreditCard,
  Fingerprint,
  FolderOpen,
  Forklift,
  Gauge,
  GraduationCap,
  HeartPulse,
  Hotel,
  Inbox,
  Kanban,
  LayoutDashboard,
  ListTodo,
  Lock,
  type LucideIcon,
  Mail,
  MessageSquare,
  MessageSquareHeart,
  Package,
  Plug,
  ReceiptText,
  ScanBarcode,
  Server,
  ShoppingBag,
  SquareArrowUpRight,
  Stethoscope,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";

export type NavBadge = "new" | "updated" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 3,
    label: "Atender",
    items: [
      { id: "errors-admin", title: "Erros", url: "/dashboard/admin/erros", icon: Bug },
      { id: "feedback-admin", title: "Feedback", url: "/dashboard/admin/feedback", icon: MessageSquareHeart },
      { id: "billing-admin", title: "Quem pagou", url: "/dashboard/admin/assinaturas", icon: Wallet },
      { id: "profit-admin", title: "Lucro", url: "/dashboard/admin/lucro", icon: ChartLine },
    ],
  },
  {
    id: 1,
    label: "Painéis",
    items: [
      {
        id: "crm",
        title: "CRM",
        url: "/dashboard/crm",
        icon: ChartBar,
      },
      {
        id: "default",
        title: "Padrão",
        url: "/dashboard/default",
        icon: LayoutDashboard,
      },
      {
        id: "finance",
        title: "Finanças",
        url: "/dashboard/finance",
        icon: Banknote,
      },
      {
        id: "analytics",
        title: "Análises",
        url: "/dashboard/analytics",
        icon: Gauge,
      },
      {
        id: "productivity",
        title: "Produtividade",
        url: "/dashboard/productivity",
        icon: ListTodo,
      },
      {
        id: "ecommerce",
        title: "E-commerce",
        url: "/dashboard/ecommerce",
        icon: ShoppingBag,
      },
      {
        id: "academy",
        title: "Escola",
        url: "/dashboard/academy",
        icon: GraduationCap,
      },
      {
        id: "logistics",
        title: "Logística",
        url: "/dashboard/logistics",
        icon: Forklift,
      },
      {
        id: "infrastructure",
        title: "Infraestrutura",
        url: "/dashboard/infrastructure",
        icon: Server,
      },
      {
        id: "file-manager",
        title: "Arquivos",
        url: "/dashboard/file-manager",
        icon: FolderOpen,
      },
      {
        id: "patient-monitoring",
        title: "Pacientes",
        url: "/dashboard/patient-monitoring",
        icon: HeartPulse,
      },
      {
        id: "crypto",
        title: "Cripto",
        url: "/dashboard/crypto",
        icon: Bitcoin,
      },
      {
        id: "healthcare",
        title: "Saúde",
        url: "/dashboard/coming-soon",
        icon: Stethoscope,
        badge: "soon",
        disabled: true,
      },
      {
        id: "pos",
        title: "Caixa (PDV)",
        url: "/dashboard/pos",
        icon: ScanBarcode,
        badge: "new",
      },
      {
        id: "hr",
        title: "RH",
        url: "/dashboard/hr",
        icon: ContactRound,
      },
      {
        id: "restaurant",
        title: "Restaurante",
        url: "/dashboard/coming-soon",
        icon: UtensilsCrossed,
        badge: "soon",
        disabled: true,
      },
      {
        id: "hotel",
        title: "Hotel",
        url: "/dashboard/coming-soon",
        icon: Hotel,
        badge: "soon",
        disabled: true,
      },
    ],
  },
  {
    id: 2,
    label: "Páginas",
    items: [
      {
        id: "products",
        title: "Produtos",
        url: "/dashboard/products",
        icon: Package,
      },
      {
        id: "email",
        title: "E-mail",
        url: "/dashboard/mail",
        icon: Mail,
      },
      {
        id: "chat",
        title: "Chat",
        url: "/dashboard/chat",
        icon: MessageSquare,
      },
      {
        id: "inbox",
        title: "Caixa de Entrada",
        url: "/dashboard/caixa",
        icon: Inbox,
      },
      {
        id: "calendar",
        title: "Calendário",
        url: "/dashboard/calendar",
        icon: Calendar,
      },
      {
        id: "kanban",
        title: "Kanban",
        url: "/dashboard/kanban",
        icon: Kanban,
      },
      {
        id: "tasks",
        title: "Tarefas",
        url: "/dashboard/tasks",
        icon: CheckSquare,
      },
      {
        id: "invoice",
        title: "Fatura",
        url: "/dashboard/invoice",
        icon: ReceiptText,
      },
      {
        id: "profile",
        title: "Perfil",
        url: "/dashboard/profile",
        icon: UserRound,
      },
      {
        id: "subscription",
        title: "Assinatura",
        url: "/dashboard/assinatura",
        icon: CreditCard,
      },
      {
        id: "integrations",
        title: "Integrações",
        url: "/dashboard/integracoes",
        icon: Plug,
      },
      {
        id: "users",
        title: "Usuários",
        url: "/dashboard/users",
        icon: Users,
      },
      {
        id: "roles",
        title: "Papéis",
        url: "/dashboard/roles",
        icon: Lock,
      },
      {
        id: "authentication",
        title: "Autenticação",
        icon: Fingerprint,
        subItems: [
          { id: "auth-login-v1", title: "Login v1", url: "/auth/v1/login", newTab: true },
          { id: "auth-login-v2", title: "Login v2", url: "/auth/v2/login", newTab: true },
          { id: "auth-register-v1", title: "Cadastro v1", url: "/auth/v1/register", newTab: true },
          { id: "auth-register-v2", title: "Cadastro v2", url: "/auth/v2/register", newTab: true },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "Diversos",
    items: [
      {
        id: "others",
        title: "Outros",
        url: "/dashboard/coming-soon",
        icon: SquareArrowUpRight,
        badge: "soon",
        disabled: true,
      },
    ],
  },
];

/** O menu completo sem os grupos de modelos que o administrador escondeu. "Diversos" (4) sai junto com "Páginas" (2). */
export function chosenGroups({ panels, pages }: { panels: boolean; pages: boolean }) {
  return sidebarItems.filter((group) => {
    if (group.id === 1) return panels;
    if (group.id === 2 || group.id === 4) return pages;
    return true;
  });
}
