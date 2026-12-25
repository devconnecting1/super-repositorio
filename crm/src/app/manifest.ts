import type { MetadataRoute } from "next";

import { APP_CONFIG } from "@/config/app-config";
import { STATUS_BAR_COLORS } from "@/lib/status-bar";

/** O que o celular lê para colocar o SIGRA na tela inicial e abrir como app, sem a barra do navegador. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: APP_CONFIG.name,
    short_name: APP_CONFIG.name,
    description: APP_CONFIG.meta.description,
    lang: "pt-BR",
    // Quem já entrou cai no Início; quem não entrou passa pelo login e volta para cá.
    start_url: "/dashboard/default",
    scope: "/",
    display: "standalone",
    background_color: STATUS_BAR_COLORS.light,
    theme_color: STATUS_BAR_COLORS.light,
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
