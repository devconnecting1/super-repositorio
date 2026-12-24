"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { z } from "zod";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { CUSTOM_PLAN } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseAmount } from "@/lib/utils";

import { updateSubscriptionValue } from "./billing/asaas";
import { billingConfig } from "./billing/config";
import { syncInvoices } from "./billing/invoices";
import type { SaveResult } from "./data-actions";
import { getPresentation } from "./session";

const schema = z.object({ companyId: z.uuid(), value: z.string().trim().max(20) });
const FAILED = "Não consegui salvar. Tente de novo.";

/**
 * Lança o valor combinado com uma empresa (plano Empresarial). Vazio tira o valor combinado.
 * Em quem já assinou, muda a assinatura no Asaas antes de gravar aqui.
 */
export async function setAgreedPrice(input: z.input<typeof schema>): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para mudar valores." };

  const parsed = schema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: FAILED };
  const { companyId, value: text } = parsed.data;

  if (text === "") {
    const removed = await admin.from("agreed_prices").delete().eq("company_id", companyId);
    if (removed.error) return { ok: false, error: FAILED };
    revalidatePath("/admin/assinaturas");
    return { ok: true };
  }

  // Só o jeito brasileiro: "899.90" viraria 89.990 se o ponto fosse tirado sem conferir.
  const value = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(text) ? parseAmount(text) : Number.NaN;
  if (!(value >= 5 && value <= 100_000)) {
    return { ok: false, error: "Digite o valor em reais, como 899,90. O mínimo é 5,00." };
  }

  const current = await admin
    .from("subscriptions")
    .select("asaas_subscription_id")
    .eq("company_id", companyId)
    .maybeSingle();
  if (current.error) return { ok: false, error: FAILED };

  const subscriptionId = current.data?.asaas_subscription_id;
  if (subscriptionId) {
    const config = billingConfig();
    if (!config) return { ok: false, error: "Falta a chave do Asaas neste site. O valor não mudou." };
    try {
      const description = `Mensalidade do SIGRA, plano ${CUSTOM_PLAN.name}`;
      const updated = await updateSubscriptionValue(config, subscriptionId, value, description);
      if (updated.value !== value) return { ok: false, error: "O Asaas não mudou o valor. Ajuste no painel dele." };
      const saved = await admin.from("subscriptions").update({ value }).eq("company_id", companyId);
      if (saved.error) throw new Error(saved.error.message);
    } catch (error) {
      console.error("valor combinado: não consegui mudar a assinatura", error);
      return { ok: false, error: "Não consegui mudar no Asaas. Tente de novo em instantes." };
    }
    // O valor já mudou lá. Se só a leitura das faturas falhar, o aviso do Asaas atualiza depois.
    await syncInvoices(admin, config, companyId, subscriptionId).catch((error) =>
      console.error("valor combinado: não consegui atualizar as faturas", error),
    );
  }

  const stored = await admin
    .from("agreed_prices")
    .upsert({ company_id: companyId, value, updated_at: new Date().toISOString() });
  if (stored.error) return { ok: false, error: FAILED };

  revalidatePath("/admin/assinaturas");
  return { ok: true };
}
