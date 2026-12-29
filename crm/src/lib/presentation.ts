// Modo apresentação: o administrador mostra o SIGRA a um cliente, com exemplos do segmento dele.
// Só vale junto do cookie assinado de administrador. Em apresentação, nada da empresa de quem
// apresenta é lido nem gravado (ver server/session.ts).
import { type SegmentId, withDeveloper } from "@/data/segments";
import type { Account } from "@/lib/account-context.client";

export const PRESENTATION_COOKIE = "sigra-apresentacao";
export const PRESENTATION_PATH = "/admin/apresentacao";
export const PRESENTATION_EXIT_PATH = "/admin/apresentacao/sair";

/** Empresas fictícias, uma por segmento. */
const COMPANIES: Record<SegmentId, string> = withDeveloper({
  loja: "Loja Ipê",
  escola: "Escola Aroeira",
  advocacia: "Duarte & Sales Advocacia",
  imobiliaria: "Imobiliária Ipê",
  clinica: "Clínica Jacarandá",
  salao: "Salão Flor de Cacau",
  restaurante: "Restaurante Sabor da Serra",
  academia: "Academia Movimento",
  oficina: "Oficina Dois Irmãos",
  assistencia: "TecFácil Assistência",
  outro: "Estúdio Ipê",
});

/** A conta fictícia que aparece na tela no lugar da de quem apresenta. */
export function presentationAccount(segment: SegmentId): Account {
  return {
    userId: "apresentacao",
    email: "marina@sigra.example",
    name: "Marina Duarte",
    companyId: "apresentacao",
    company: COMPANIES[segment],
    segment,
    teamSize: null,
    role: "owner",
    presentation: true,
  };
}
