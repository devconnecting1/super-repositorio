"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";

import type { SaveResult } from "./data-actions";
import { getDeveloperAccess } from "./developer";

const FAILED = "Não consegui salvar. Tente de novo.";

const whole = z.coerce.number().int().min(1).max(1_000_000_000);

const schema = z.object({
  name: z.string().trim().min(1).max(60),
  databaseMb: whole,
  storageGb: whole,
  egressGb: whole,
});

export type ServerLimitsInput = Record<keyof z.input<typeof schema>, string>;

/** Troca o que o servidor do SIGRA aguenta. Só o desenvolvedor, com o código digitado neste navegador. */
export async function saveServerLimits(input: ServerLimitsInput): Promise<SaveResult> {
  if ((await getDeveloperAccess()) !== "liberado") return { ok: false, error: "Entre de novo em /admin." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Preencha o nome e use números inteiros maiores que zero." };

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Falta a chave secreta do Supabase neste site." };
  const { name, databaseMb, storageGb, egressGb } = parsed.data;
  const saved = await admin.from("server_limits").upsert({
    id: 1,
    name,
    database_mb: databaseMb,
    storage_gb: storageGb,
    egress_gb: egressGb,
    updated_at: new Date().toISOString(),
  });
  if (saved.error) return { ok: false, error: FAILED };

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
