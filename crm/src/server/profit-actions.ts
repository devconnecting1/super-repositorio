"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { readXlsx, type Sheet, SheetError } from "@/lib/xlsx";

import type { SaveResult } from "./data-actions";
import { getPresentation } from "./session";

// Abaixo do limite de 1 MB que o Next aceita num envio.
const MAX_BYTES = 900_000;
const FAILED = "Não consegui salvar. Tente de novo.";

/** Troca a planilha mostrada na tela Lucro pela que o administrador escolheu. */
export async function saveProfitSheet(form: FormData): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para trocar a planilha." };

  const file = form.get("planilha");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Escolha a planilha." };
  if (file.size > MAX_BYTES) return { ok: false, error: "A planilha é grande demais. O máximo é 900 KB." };

  let sheets: Sheet[];
  try {
    sheets = readXlsx(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    return { ok: false, error: error instanceof SheetError ? error.message : FAILED };
  }

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Falta a chave secreta do Supabase neste site." };
  const saved = await admin
    .from("profit_sheets")
    .upsert({ id: 1, file_name: file.name.slice(0, 200), sheets, updated_at: new Date().toISOString() });
  if (saved.error) {
    console.error("planilha de lucro: não consegui gravar", saved.error.message);
    return { ok: false, error: FAILED };
  }

  revalidatePath("/dashboard/admin/lucro");
  return { ok: true };
}
