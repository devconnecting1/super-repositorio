import type { MetadataRoute } from "next";

import { APP_CONFIG } from "@/config/app-config";

// Só as páginas abertas. O painel pede login e fica fora do mapa.
const PUBLIC_ROUTES = [
  "/",
  "/precos",
  "/balcao",
  "/privacidade",
  "/termos",
  "/auth/v1/login",
  "/auth/v2/login",
  "/auth/v1/register",
  "/auth/v2/register",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map((route) => ({
    url: new URL(route, APP_CONFIG.url).href,
  }));
}
