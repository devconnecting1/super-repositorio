"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { findSegment } from "@/data/segments";
import { type NameRow, ORIGIN_LIMITS, planNames, rowsSchema, STAGE_LIMITS } from "@/lib/pipeline";

import type { SaveResult } from "./data-actions";
import { getSession } from "./session";
import { unlockSettings } from "./settings-lock";

const inputSchema = z.object({ stages: rowsSchema(STAGE_LIMITS), origins: rowsSchema(ORIGIN_LIMITS) });

/** As etapas e as origens da empresa. Quem estava num nome que mudou acompanha. Só o dono muda. */
export async function savePipeline(input: { stages: NameRow[]; origins: NameRow[] }): Promise<SaveResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira as etapas e as origens e tente de novo." };

  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão terminou. Entre de novo." };
  // O banco também barra.
  if (session.account.role !== "owner") return { ok: false, error: "Só o dono da conta muda as etapas." };
  const locked = await unlockSettings();
  if (locked) return { ok: false, error: locked };

  const { account } = session;
  const segment = findSegment(account.segment);
  const channels = segment.channels.map((channel) => channel.name);
  const stages = planNames(parsed.data.stages, account.stages ?? segment.stages, segment.stages);
  if ("error" in stages) return { ok: false, error: stages.error };
  const origins = planNames(parsed.data.origins, account.origins ?? channels, channels);
  if ("error" in origins) return { ok: false, error: origins.error };

  // Uma função no banco: as listas e os cadastros mudam juntos ou não muda nada.
  const { error } = await session.db.rpc("save_pipeline", {
    new_stages: stages.value,
    new_origins: origins.value,
    stage_renames: stages.renames,
    origin_renames: origins.renames,
  });
  if (error) return { ok: false, error: "Não consegui salvar. Tente de novo." };
  if (session.db !== session.supabase) {
    // No projeto do cliente a função já gravou; o central guarda as mesmas listas, que a sessão lê.
    const saved = await session.db.from("companies").select("stages, origins").eq("id", account.companyId).single();
    const copied = saved.data
      ? await session.supabase.from("companies").update(saved.data).eq("id", account.companyId)
      : saved;
    if (copied.error) return { ok: false, error: "Não consegui salvar. Tente de novo." };
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
