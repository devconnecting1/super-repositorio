// O que a tela Assinatura mostra.
import type { Session } from "../session";

export interface InvoiceItem {
  id: string;
  value: number;
  /** "2026-01-31" */
  due: string;
  status: "pendente" | "paga" | "cancelada";
}

export interface OpenInvoice extends InvoiceItem {
  pix: { image: string; code: string } | null;
  boleto: { line: string; url: string } | null;
  cardUrl: string;
}

export type BillingPage =
  | { state: "demo"; price: number | null }
  | { state: "closed" }
  | { state: "new"; price: number; company: string; isOwner: boolean; test: boolean }
  | { state: "active"; test: boolean; open: OpenInvoice | null; history: InvoiceItem[] };

export async function isOwner({ supabase, account }: Session) {
  const { data } = await supabase.from("company_members").select("role").eq("user_id", account.userId).maybeSingle();
  return data?.role === "owner";
}

// PRÉVIA: dados de exemplo. Nunca juntar esta branch.
const EXEMPLO_QR = "iVBORw0KGgoAAAANSUhEUgAAAMYAAADGAQAAAACh4MLwAAABqUlEQVR4nO2YQYpcMQxEn9sfsvSHPkAfRf8GOdLQR8oN/CEXyQEC8rJBprJw9yKQIZBFRosxXthoU5RcJclF/HnNyzsB+IwAcoDqVt3kgAFg8fHYLmCSaPe5A1T1Kskz8HYBSjkYR9UdbJaDUbb/jOCvkXGU2736ByJ4L2KP3RjH49bTYENukqpE69Utmqokz6CF33S6NpBDpxttuW/fIMapwbon8F7k0LTokhuty6kpcroBceVx9e3nvs5zZ948CW9VfVmH1CUF0JSAN+REk9SrFFjA85ABm/SizgCpB0gZeLvAWW79sfPYAZs7X6QcNQtJq75H65KiKSBLTt2iaW0wqQORRgu0Xh25VelZtlL4G1KnPRNKW8lVjpqF3AKAqk5TdQLLoVOk9cwUrbNeGmm8Vyuby377akuy6HQtZ7Vtz4kmCW8OUKVldIFVT+IhrzmLc5bCeKtOQPUMdWEDyppJm8/rNzgLtkUGbK/IeNs4gbkTrTOOBNi21+HU+Po9KM0nZ4wMvG2AnhDPKFZ/HGdL0vde4CylgM2bqvr6ecjRI5XPP65/ivwC8pU7me5tYDQAAAAASUVORK5CYII=";

export async function getBillingPage(tela?: string): Promise<BillingPage> {
  if (tela === "assinar") return { state: "new", price: 99.9, company: "Estúdio Ipê", isOwner: true, test: true };

  return {
    state: "active",
    test: true,
    open: {
      id: "exemplo-3",
      value: 99.9,
      due: "2026-12-26",
      status: "pendente",
      pix: { image: EXEMPLO_QR, code: "EXEMPLO-DE-PIX-COPIA-E-COLA-NAO-PAGAR" },
      boleto: { line: "00000.00000 00000.000000 00000.000000 0 00000000000000", url: "#" },
      cardUrl: "#",
    },
    history: [
      { id: "exemplo-3", value: 99.9, due: "2026-12-26", status: "pendente" },
      { id: "exemplo-2", value: 99.9, due: "2026-11-26", status: "paga" },
      { id: "exemplo-1", value: 99.9, due: "2026-10-26", status: "paga" },
    ],
  };
}
