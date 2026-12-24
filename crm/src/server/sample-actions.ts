"use server";

import { revalidatePath } from "next/cache";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/admin";

import { getOverdueDays, readOnlyMessage } from "./billing/state";
import type { SaveResult } from "./data-actions";
import { deleteSamples } from "./samples";
import { getSession } from "./session";

const FAILED = "Não consegui apagar os exemplos. Tente de novo.";

/** "Apagar exemplos": some o que veio de exemplo; o que a pessoa criou ou mudou fica. */
export async function removeSamples(): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão terminou. Entre de novo." };
  if (session.account.role !== "owner") return { ok: false, error: "Só o dono da conta apaga os exemplos." };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: FAILED };

  if (await deleteSamples(session)) return { ok: false, error: FAILED };
  const saved = await admin
    .from("companies")
    .update({ samples_removed_at: new Date().toISOString() })
    .eq("id", session.account.companyId);
  if (saved.error) return { ok: false, error: FAILED };

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
