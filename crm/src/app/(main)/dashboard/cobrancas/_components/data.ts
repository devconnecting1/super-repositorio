import { addDays, format, parseISO } from "date-fns";

import { SAMPLE_NAMES } from "@/data/sample-names";
import { type SegmentId, withDeveloper } from "@/data/segments";
import { formatCurrency } from "@/lib/utils";
import { firstName } from "@/lib/whatsapp";

export interface Charge {
  id: string;
  person: string;
  description: string;
  value: number;
  /** Dias até o vencimento; negativo quando já venceu. */
  dueInDays: number;
  paid: boolean;
  /** "2026-01-31". Os exemplos não têm: a data sai de dueInDays. */
  due?: string;
  /** Quando foi marcada como paga. */
  paidAt?: string;
  /** Telefone do cadastro com o mesmo nome em Clientes. */
  phone?: string;
  /** Página de pagamento na Stripe da empresa. */
  paymentUrl?: string;
  paymentStatus?: "aberta" | "paga" | "estornada";
}

export type ChargeStatus = "Pendente" | "Atrasada" | "Paga";

/** O que cada segmento costuma cobrar, com um valor de exemplo. */
const ITEMS: Record<SegmentId, [description: string, value: number][]> = withDeveloper({
  loja: [
    ["Compra parcelada, 1 de 3", 120],
    ["Compra parcelada, 2 de 3", 120],
    ["Pedido sob encomenda", 260],
  ],
  escola: [
    ["Mensalidade de Inglês", 260],
    ["Mensalidade de Informática", 220],
    ["Mensalidade de Música", 240],
  ],
  advocacia: [
    ["Honorários, parcela 2 de 4", 900],
    ["Consulta", 300],
    ["Honorários do contrato", 1500],
  ],
  imobiliaria: [
    ["Aluguel", 1400],
    ["Taxa de administração", 140],
    ["Comissão de venda", 4800],
  ],
  clinica: [
    ["Consulta", 220],
    ["Exame", 150],
    ["Sessão de retorno", 120],
  ],
  salao: [
    ["Pacote de corte e barba", 110],
    ["Coloração", 180],
    ["Plano mensal de escova", 160],
  ],
  restaurante: [
    ["Conta do mês", 340],
    ["Encomenda para festa", 620],
    ["Marmitas da semana", 125],
  ],
  academia: [
    ["Plano mensal", 110],
    ["Plano trimestral", 300],
    ["Avaliação física", 60],
  ],
  oficina: [
    ["Revisão completa", 650],
    ["Troca de óleo", 180],
    ["Freios dianteiros", 420],
  ],
  assistencia: [
    ["Conserto de notebook", 320],
    ["Troca de tela de celular", 280],
    ["Contrato de manutenção", 450],
  ],
  outro: [
    ["Consultoria", 500],
    ["Instalação", 350],
    ["Manutenção mensal", 290],
  ],
});

// Vencimento em dias a partir de hoje e se já foi paga, para os exemplos fazerem sentido em qualquer data.
const SCHEDULE: [dueInDays: number, paid: boolean][] = [
  [-6, false],
  [0, false],
  [3, false],
  [-12, true],
  [8, false],
  [-2, false],
  [-9, true],
  [15, false],
];

export function sampleCharges(segment: SegmentId): Charge[] {
  const items = ITEMS[segment];
  return SCHEDULE.map(([dueInDays, paid], index) => {
    const [description, value] = items[index % items.length];
    return { id: String(index + 1), person: SAMPLE_NAMES[index], description, value, dueInDays, paid };
  });
}

export function chargeStatus(charge: Charge): ChargeStatus {
  if (charge.paid) return "Paga";
  return charge.dueInDays < 0 ? "Atrasada" : "Pendente";
}

/** O lembrete que a pessoa envia pelo próprio WhatsApp, com o link de pagamento quando houver. */
export function reminderText(charge: Charge, company: string | null, today: Date) {
  const day = format(charge.due ? parseISO(charge.due) : addDays(today, charge.dueInDays), "dd/MM");
  const when = charge.dueInDays === 0 ? "vence hoje" : `${charge.dueInDays < 0 ? "venceu" : "vence"} em ${day}`;
  const from = company ? `Um lembrete de ${company}` : "Um lembrete";
  const value = formatCurrency(charge.value);
  const link = charge.paymentUrl ? ` Para pagar por boleto ou cartão: ${charge.paymentUrl}` : "";
  return `Oi, ${firstName(charge.person)}! ${from}: ${charge.description}, ${value}, ${when}.${link}`;
}

export function dueLabel({ dueInDays, paid, paymentStatus }: Charge): string {
  if (paid) return "Pagamento recebido";
  if (paymentStatus === "estornada") return "Pagamento estornado";
  if (dueInDays < 0) return dueInDays === -1 ? "Venceu ontem" : `Venceu há ${-dueInDays} dias`;
  if (dueInDays === 0) return "Vence hoje";
  return dueInDays === 1 ? "Vence amanhã" : `Vence em ${dueInDays} dias`;
}
