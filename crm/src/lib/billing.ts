// Regras da mensalidade do SIGRA. Os mesmos prazos valem no banco (supabase/migrations/*_mensalidades.sql).

export const BILLING_PATH = "/dashboard/assinatura";
export const READ_ONLY_AFTER_DAYS = 7;
export const BLOCK_AFTER_DAYS = 30;

export type Access = "em-dia" | "atrasada" | "so-leitura" | "bloqueada";

export function accessFor(overdueDays: number): Access {
  if (overdueDays >= BLOCK_AFTER_DAYS) return "bloqueada";
  if (overdueDays >= READ_ONLY_AFTER_DAYS) return "so-leitura";
  return overdueDays > 0 ? "atrasada" : "em-dia";
}
