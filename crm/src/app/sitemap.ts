import type { MetadataRoute } from "next";

import { APP_CONFIG } from "@/config/app-config";
import { isClientPath } from "@/lib/access";

const PUBLIC_ROUTES = [
  "/",
  "/privacidade",
  "/termos",
  "/dashboard/crm",
  "/dashboard/clientes",
  "/dashboard/cobrancas",
  "/dashboard/cardapio",
  "/dashboard/servicos",
  "/dashboard/planos",
  "/dashboard/pedidos",
  "/dashboard/orcamentos",
  "/dashboard/ordens",
  "/dashboard/chamados",
  "/dashboard/atendimentos",
  "/dashboard/visitas",
  "/dashboard/matriculas",
  "/dashboard/turmas",
  "/dashboard/processos",
  "/dashboard/prazos",
  "/dashboard/imoveis",
  "/dashboard/contratos",
  "/dashboard/default",
  "/dashboard/finance",
  "/dashboard/analytics",
  "/dashboard/productivity",
  "/dashboard/ecommerce",
  "/dashboard/products",
  "/dashboard/academy",
  "/dashboard/logistics",
  "/dashboard/infrastructure",
  "/dashboard/file-manager",
  "/dashboard/patient-monitoring",
  "/dashboard/crypto",
  "/dashboard/pos",
  "/dashboard/hr",
  "/dashboard/calendar",
  "/dashboard/kanban",
  "/dashboard/tasks",
  "/dashboard/invoice",
  "/dashboard/profile",
  "/dashboard/users",
  "/dashboard/roles",
  "/auth/v1/login",
  "/auth/v2/login",
  "/auth/v1/register",
  "/auth/v2/register",
  "/boas-vindas",
  "/chat",
  "/mail",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  // Quem chega sem escolher ramo não abre os módulos dos outros ramos: eles ficam fora do mapa.
  const open = PUBLIC_ROUTES.filter(
    (route) => !/^\/(dashboard|mail|chat)/.test(route) || isClientPath(route, undefined, undefined),
  );

  return open.map((route) => ({
    url: new URL(route, APP_CONFIG.url).href,
  }));
}
