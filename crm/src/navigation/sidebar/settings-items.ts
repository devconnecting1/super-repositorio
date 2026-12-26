import {
  Bot,
  Building2,
  CreditCard,
  Gauge,
  Landmark,
  LayoutGrid,
  ListOrdered,
  MessageSquareText,
  Palette,
  Plug,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

import { BILLING_PATH } from "@/lib/billing";
import { INTEGRATIONS_PATH } from "@/lib/google";
import {
  AI_PATH,
  APPEARANCE_PATH,
  COMPANY_PATH,
  MESSAGES_PATH,
  MODULES_PATH,
  PIPELINE_PATH,
  PROFILE_PATH,
  RECEIVING_PATH,
  SECURITY_PATH,
  TEAM_PATH,
  USAGE_PATH,
} from "@/lib/settings";

import type { NavGroup, NavMainLinkItem } from "./sidebar-items";

export type SettingsItem = NavMainLinkItem & {
  /** A frase que aparece sob o título, na janela de Configurações. */
  description: string;
  /** Endereço de uma tela do menu. Sem ela no menu da empresa, o item não aparece. */
  needs?: string;
};

interface SettingsGroup extends NavGroup {
  items: SettingsItem[];
}

/** O menu de Configurações, o mesmo para cliente e administrador. */
export const settingsItems: SettingsGroup[] = [
  {
    id: 10,
    label: "Sua conta",
    items: [
      {
        id: "profile",
        title: "Perfil",
        url: PROFILE_PATH,
        icon: UserRound,
        description: "Como você aparece no SIGRA.",
      },
      {
        id: "security",
        title: "Segurança",
        url: SECURITY_PATH,
        icon: ShieldCheck,
        description: "Senha, aparelhos e exclusão da conta.",
      },
      {
        id: "appearance",
        title: "Aparência",
        url: APPEARANCE_PATH,
        icon: Palette,
        description: "Como o painel fica neste aparelho.",
      },
    ],
  },
  {
    id: 11,
    label: "Sua empresa",
    items: [
      {
        id: "company",
        title: "Empresa",
        url: COMPANY_PATH,
        icon: Building2,
        description: "O que o SIGRA sabe sobre o seu negócio.",
      },
      {
        id: "modules",
        title: "Módulos",
        url: MODULES_PATH,
        icon: LayoutGrid,
        description: "O que aparece no menu da sua empresa.",
      },
      {
        id: "messages",
        title: "Mensagens",
        url: MESSAGES_PATH,
        icon: MessageSquareText,
        description: "As mensagens prontas do botão WhatsApp.",
      },
      {
        id: "pipeline",
        title: "Etapas e origens",
        url: PIPELINE_PATH,
        icon: ListOrdered,
        description: "O caminho no funil e de onde as pessoas chegam.",
      },
      {
        id: "receiving",
        title: "Pix, boleto e nota",
        url: RECEIVING_PATH,
        icon: Landmark,
        description: "A conta que recebe pela sua empresa e os dados da nota fiscal.",
        needs: "/dashboard/cobrancas",
      },
      { id: "team", title: "Equipe", url: TEAM_PATH, icon: Users, description: "Quem usa o SIGRA na sua empresa." },
      {
        id: "subscription",
        title: "Assinatura",
        url: BILLING_PATH,
        icon: CreditCard,
        description: "A mensalidade do SIGRA, por Pix, boleto, crédito ou débito.",
      },
      {
        id: "usage",
        title: "Uso do plano",
        url: USAGE_PATH,
        icon: Gauge,
        description: "Quanto do seu plano já está em uso. Atualiza sozinho.",
      },
      {
        id: "integrations",
        title: "Integrações",
        url: INTEGRATIONS_PATH,
        icon: Plug,
        description: "A sua própria conta Google. Cada ligação pede só o acesso dela.",
      },
      {
        id: "ai",
        title: "Assistentes de IA",
        url: AI_PATH,
        icon: Bot,
        description: "Ligue o Claude ou o ChatGPT ao SIGRA e escolha o que eles podem fazer.",
      },
    ],
  },
];
