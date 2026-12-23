// Quem já está no Asaas da empresa: o cadastro em Clientes com o mesmo nome e o vínculo feito na cobrança.
import { findByName } from "@/lib/people";
import type { SupabaseAdmin } from "@/lib/supabase/admin";

export async function knownCustomer(admin: SupabaseAdmin, companyId: string, person: string) {
  const clients = await admin.from("clients").select("id, name").eq("company_id", companyId).limit(5000);
  if (clients.error) throw new Error(clients.error.message);
  const client = findByName(clients.data, person);
  if (!client) return { clientId: null, customerId: null };

  const linked = await admin
    .from("gateway_customers")
    .select("asaas_customer_id")
    .eq("company_id", companyId)
    .eq("client_id", client.id)
    .maybeSingle();
  if (linked.error) throw new Error(linked.error.message);
  return { clientId: client.id, customerId: linked.data?.asaas_customer_id ?? null };
}

/** "nenhum": nasceu sem avisos, e a cobrança liga o que a empresa escolheu quando gerar o boleto. */
export async function linkCustomer(admin: SupabaseAdmin, companyId: string, clientId: string, customerId: string) {
  const link = { company_id: companyId, client_id: clientId, asaas_customer_id: customerId, notify: "nenhum" as const };
  const { error } = await admin.from("gateway_customers").upsert(link);
  if (error) throw new Error(error.message);
}
