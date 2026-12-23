// Quem pagou e quem deve. Só a visão de administrador chama: lê todas as empresas com a chave secreta.
import { createAdminClient } from "@/lib/supabase/admin";

export interface CompanyBilling {
  id: string;
  name: string;
  /** null quando a empresa não assinou. */
  value: number | null;
  phone: string;
  open: { value: number; due: string } | null;
  lastPaid: string | null;
}

export async function listCompanyBilling(): Promise<CompanyBilling[] | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const [companies, subscriptions, invoices] = await Promise.all([
    admin.from("companies").select("id, name").order("created_at", { ascending: false }),
    admin.from("subscriptions").select("company_id, value, contact_phone, asaas_subscription_id"),
    admin.from("invoices").select("company_id, value, due_date, status, paid_at").order("due_date"),
  ]);
  const failed = companies.error ?? subscriptions.error ?? invoices.error;
  if (failed) throw new Error(failed.message);

  return (companies.data ?? []).map((company) => {
    const subscription = subscriptions.data?.find(
      (item) => item.company_id === company.id && item.asaas_subscription_id,
    );
    const own = invoices.data?.filter((invoice) => invoice.company_id === company.id) ?? [];
    const open = own.find((invoice) => invoice.status === "pendente");

    return {
      id: company.id,
      name: company.name,
      value: subscription?.value ?? null,
      phone: subscription?.contact_phone ?? "",
      open: open ? { value: open.value, due: open.due_date } : null,
      lastPaid: own.findLast((invoice) => invoice.status === "paga")?.paid_at ?? null,
    };
  });
}
