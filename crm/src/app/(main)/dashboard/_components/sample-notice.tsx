"use client";

import { usePathname } from "next/navigation";

import { useAccount } from "@/lib/account-context.client";

/** Telas que já leem e gravam os dados da empresa. */
const SAVED = new Set(
  [
    "clientes",
    "cobrancas",
    "cardapio",
    "servicos",
    "planos",
    "pedidos",
    "orcamentos",
    "ordens",
    "chamados",
    "atendimentos",
    "visitas",
    "matriculas",
    "turmas",
    "processos",
    "prazos",
    "imoveis",
    "contratos",
    "assinatura",
    "notas",
    "profile",
    "default",
    "crm",
    "calendar",
    "tasks",
    "finance",
    "file-manager",
    "analytics",
  ].map((screen) => `/dashboard/${screen}`),
);

/** Para quem tem conta não confundir os exemplos das outras telas com os próprios dados. */
export function SampleNotice() {
  const pathname = usePathname();
  // Na apresentação o aviso fixo do topo já diz que tudo é exemplo.
  const presenting = useAccount()?.presentation;
  if (presenting || SAVED.has(pathname)) return null;

  return (
    <p className="bg-muted/50 mb-4 rounded-lg border p-3 text-sm">
      Esta tela ainda mostra dados de exemplo, que não são da sua empresa.
    </p>
  );
}
