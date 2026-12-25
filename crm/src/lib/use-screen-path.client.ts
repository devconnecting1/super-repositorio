"use client";

import { useSelectedLayoutSegments } from "next/navigation";

/**
 * O endereço da tela que está no painel. Com a janela de Configurações aberta, o endereço do navegador é o da
 * janela, e o daqui continua sendo o da tela de trás.
 */
export function useScreenPath() {
  return ["/dashboard", ...useSelectedLayoutSegments().filter((segment) => !segment.startsWith("("))].join("/");
}
