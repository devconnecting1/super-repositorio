// Quem pagou e quem deve. Só a visão de administrador chama: lê todas as empresas com a chave secreta.
import { DEVELOPER_SEGMENT, findSegment, type SegmentId } from "@/data/segments";
import type { AnyPlanId } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { dataAdmin } from "@/server/client-project/data";

export interface CompanyBilling {
  id: string;
  name: string;
  segment: SegmentId;
  /** null quando a empresa não assinou. */
  value: number | null;
  /** O pedido à espera do primeiro PIX. */
  requested: { value: number; plan: AnyPlanId | null } | null;
  /** Valor combinado (plano Empresarial), quando houver. */
  agreed: number | null;
  /** O plano de quem assinou. */
  plan: AnyPlanId | null;
  phone: string;
  open: { id: string; value: number; due: string } | null;
  lastPaid: string | null;
  /** Fotos e arquivos guardados, em bytes; total null é sem limite. */
  storage: { used: number; total: number | null } | null;
  /** O projeto do Supabase só desta empresa, quando ela já entrou na fila. */
  project: { status: string; org_name: string | null; detail: string | null } | null;
}

export async function listCompanyBilling(): Promise<CompanyBilling[] | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const [companies, subscriptions, invoices, agreedPrices, storage, projects] = await Promise.all([
    // A conta do desenvolvedor não é cliente: fica fora da lista.
    admin
      .from("companies")
      .select("id, name, segment")
      .neq("segment", DEVELOPER_SEGMENT)
      .order("created_at", { ascending: false }),
    admin.from("subscriptions").select("company_id, value, contact_phone, active_since, ended_at, plan"),
    admin.from("invoices").select("id, company_id, value, due_date, status, paid_at").order("due_date"),
    admin.from("agreed_prices").select("company_id, value"),
    // As duas só existem depois das migrações: sem elas, a lista continua aparecendo.
    admin.rpc("companies_storage"),
    admin.from("client_projects").select("company_id, status, org_name, detail"),
  ]);
  const failed = companies.error ?? subscriptions.error ?? invoices.error ?? agreedPrices.error;
  if (failed) throw new Error(failed.message);

  const projectStorage = new Map<string, CompanyBilling["storage"]>();
  await Promise.all(
    (projects.data ?? [])
      .filter((project) => project.status === "pronto")
      .map(async ({ company_id: companyId }) => {
        const data = await dataAdmin(companyId).catch(() => null);
        const found = await data?.rpc("companies_storage");
        const row = found?.data?.find((item) => item.company_id === companyId);
        if (row) projectStorage.set(companyId, row);
      }),
  );

  return (companies.data ?? []).map((company) => {
    const row = subscriptions.data?.find((item) => item.company_id === company.id);
    const subscription = row?.active_since ? row : null;
    const requested = row && !row.active_since && !row.ended_at ? row : null;
    const own = invoices.data?.filter((invoice) => invoice.company_id === company.id) ?? [];
    const open = own.find((invoice) => invoice.status === "pendente");
    return {
      id: company.id,
      name: company.name,
      segment: findSegment(company.segment as SegmentId).id,
      // O valor da assinatura, que as trocas de plano na visão de administrador atualizam na hora.
      value: subscription?.value ?? null,
      requested: requested ? { value: requested.value, plan: requested.plan } : null,
      agreed: agreedPrices.data?.find((item) => item.company_id === company.id)?.value ?? null,
      plan: subscription?.plan ?? null,
      phone: row?.contact_phone ?? "",
      open: open ? { id: open.id, value: open.value, due: open.due_date } : null,
      lastPaid: own.findLast((invoice) => invoice.status === "paga")?.paid_at ?? null,
      storage: projectStorage.get(company.id) ?? storage.data?.find((item) => item.company_id === company.id) ?? null,
      project: projects.data?.find((item) => item.company_id === company.id) ?? null,
    };
  });
}
