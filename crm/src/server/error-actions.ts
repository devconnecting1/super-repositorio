"use server";

// O que o administrador faz na tela de erros.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";

import { z } from "zod";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { RELEASE } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";

import type { SaveResult } from "./data-actions";
import { setIssueState, syncIssue } from "./errors/issues";
import { errorStore, recordError } from "./errors/record";
import { getPresentation } from "./session";

const PATH = "/dashboard/admin/erros";

async function refusal() {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return "Entre de novo em /admin.";
  if (await getPresentation()) return "Saia da apresentação para mudar isso.";
  return null;
}

const schema = z.object({ id: z.uuid(), resolved: z.boolean() });

/** Marca como resolvido, ou reabre, aqui e no Issue. */
export async function setErrorResolved(input: z.input<typeof schema>): Promise<SaveResult> {
  const refused = await refusal();
  if (refused) return { ok: false, error: refused };

  const parsed = schema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: "Não consegui salvar. Tente de novo." };
  const { id, resolved } = parsed.data;

  const saved = await admin
    .from("app_errors")
    .update({ resolved_at: resolved ? new Date().toISOString() : null })
    .eq("id", id)
    .select("issue_number")
    .maybeSingle();
  if (saved.error) return { ok: false, error: "Não consegui salvar. Tente de novo." };

  const issue = saved.data?.issue_number;
  if (issue) after(() => setIssueState(issue, resolved));
  revalidatePath(PATH);
  return { ok: true };
}

/** Confere o caminho inteiro depois de publicar: grava um aviso e, com o token, cria o Issue. */
export async function sendTestError(): Promise<{ ok: boolean; message: string }> {
  const refused = await refusal();
  if (refused) return { ok: false, message: refused };

  const recorded = await recordError({
    level: "aviso",
    source: "servidor",
    name: "AvisoDeTeste",
    message: "Aviso de teste enviado pela tela do administrador",
    route: PATH,
    release: RELEASE,
  });
  if (!recorded) return { ok: false, message: "Não consegui gravar o aviso no banco." };
  revalidatePath(PATH);

  const store = errorStore();
  const { item, sync } = recorded;
  if (!sync || !store) {
    return {
      ok: true,
      message: item.issue_number
        ? `Aviso gravado. O Issue nº ${item.issue_number} já existe: marque como resolvido para testar de novo.`
        : "Aviso gravado aqui. Nenhum Issue foi criado agora.",
    };
  }
  const number = await syncIssue(store, item);
  return number
    ? { ok: true, message: `Aviso gravado e enviado para o Issue nº ${number}.` }
    : { ok: false, message: "Gravei o aviso, mas o Issue não foi criado. Confira o token." };
}
