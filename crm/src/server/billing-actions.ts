"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { BILLING_PATH } from "@/lib/billing";
import { CUSTOM_PLAN, PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { sigraPix } from "./billing/config";
import { isOwner } from "./billing/page-data";
import { seatsRefusal } from "./billing/plan";
import { mirrorCompany } from "./client-project/mirror";
import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { isSettingsLocked, SETTINGS_LOCKED } from "./settings-lock";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const CLOSED = "A assinatura ainda não está aberta. Nada foi cobrado.";
const UNAVAILABLE = "Não consegui registrar o pedido. Tente de novo em instantes.";

const subscribeSchema = z.object({
  phone: z
    .string()
    .transform((text) => text.replace(/\D/g, ""))
    .pipe(z.string().regex(/^(\d{10,11})?$/)),
  plan: z.enum(PLANS.map((plan) => plan.id)),
});

/**
 * O pedido de assinatura. Nada é cobrado sozinho: a tela mostra o PIX, a pessoa paga no banco dela e a assinatura
 * começa quando o pagamento é conferido (server/admin-billing-actions.ts).
 */
export async function subscribe(input: z.input<typeof subscribeSchema>): Promise<SaveResult> {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira o telefone com DDD." };

  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };
  const admin = createAdminClient();
  if (!admin || !(await sigraPix())) return { ok: false, error: CLOSED };
  if (!(await isOwner(session))) return { ok: false, error: "Só o dono da conta pode assinar." };

  const { companyId } = session.account;
  const { phone, plan } = parsed.data;

  // O preço sai daqui, nunca do navegador. Com valor combinado, é ele que vale.
  const agreed = await admin.from("agreed_prices").select("value").eq("company_id", companyId).maybeSingle();
  if (agreed.error) return { ok: false, error: UNAVAILABLE };
  const listed = PLANS.find((item) => item.id === plan) ?? PLANS[0];
  const chosen = agreed.data ? CUSTOM_PLAN : listed;
  const price = agreed.data?.value ?? listed.price;
  const refusal = await seatsRefusal(admin, companyId, chosen);
  if (refusal) return { ok: false, error: refusal };

  const current = await admin.from("subscriptions").select("active_since").eq("company_id", companyId).maybeSingle();
  if (current.error) {
    reportWarning("assinatura: não consegui ler o pedido", current.error);
    return { ok: false, error: UNAVAILABLE };
  }
  // Uma linha por empresa. Ela só vira assinatura quando o primeiro PIX é conferido.
  if (!current.data?.active_since) {
    const saved = await admin.from("subscriptions").upsert({
      company_id: companyId,
      value: price,
      contact_phone: phone,
      plan: chosen.id,
      seats: chosen.seats,
      storage_gb: chosen.storageGb,
      photos_per_record: chosen.photos,
      ended_at: null,
    });
    if (saved.error) {
      reportWarning("assinatura: não consegui registrar o pedido", saved.error);
      return { ok: false, error: UNAVAILABLE };
    }
    await mirrorCompany(companyId);
  }

  revalidatePath(BILLING_PATH);
  return { ok: true };
}
