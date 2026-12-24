import { Building2, CreditCard, Palette, Plug, ShieldCheck, UserRound, Users } from "lucide-react";

import { BILLING_PATH } from "@/lib/billing";
import { INTEGRATIONS_PATH } from "@/lib/google";
import { APPEARANCE_PATH, COMPANY_PATH, PROFILE_PATH, SECURITY_PATH, TEAM_PATH } from "@/lib/settings";

import type { NavGroup, NavMainLinkItem } from "./sidebar-items";

interface SettingsGroup extends NavGroup {
  items: NavMainLinkItem[];
}

/** O menu de Configurações, o mesmo para cliente e administrador. */
export const settingsItems: SettingsGroup[] = [
  {
    id: 10,
    label: "Sua conta",
    items: [
      { id: "profile", title: "Perfil", url: PROFILE_PATH, icon: UserRound },
      { id: "security", title: "Segurança", url: SECURITY_PATH, icon: ShieldCheck },
      { id: "appearance", title: "Aparência", url: APPEARANCE_PATH, icon: Palette },
    ],
  },
  {
    id: 11,
    label: "Sua empresa",
    items: [
      { id: "company", title: "Empresa", url: COMPANY_PATH, icon: Building2 },
      { id: "team", title: "Equipe", url: TEAM_PATH, icon: Users },
      { id: "subscription", title: "Assinatura", url: BILLING_PATH, icon: CreditCard },
      { id: "integrations", title: "Integrações", url: INTEGRATIONS_PATH, icon: Plug },
    ],
  },
];
