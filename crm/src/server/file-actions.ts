"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { FILES_BUCKET, fileName, filePath, MAX_FILE_BYTES } from "@/lib/files";
import { storageRefusal } from "@/lib/storage";
import { supabaseConfig } from "@/lib/supabase/config";

import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { getSession, type Session } from "./session";
import { getStorageUsage } from "./storage";
import { randomUUID } from "node:crypto";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const FAILED = "Não consegui concluir. Tente de novo.";
const TOO_BIG = "O arquivo passa de 20 MB.";

type Failure = { ok: false; error: string };

export type UploadTicket = { ok: true; url: string; key: string; path: string; token: string } | Failure;

const uploadSchema = z.object({ name: z.string().trim().min(1).max(255), size: z.number().int().min(0) });

/** Autoriza o envio de um arquivo direto do navegador para a pasta da empresa. */
export async function prepareUpload(input: z.input<typeof uploadSchema>): Promise<UploadTicket> {
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILED };
  if (parsed.data.size > MAX_FILE_BYTES) return { ok: false, error: TOO_BIG };

  const session = await getSession();
  const config = supabaseConfig();
  if (!session || !config) return { ok: false, error: NO_SESSION };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };

  const full = storageRefusal(await getStorageUsage(session), parsed.data.size);
  if (full) return { ok: false, error: full };

  const path = filePath(session.account.companyId, randomUUID(), parsed.data.name);
  const { data, error } = await session.supabase.storage.from(FILES_BUCKET).createSignedUploadUrl(path);
  if (error) return { ok: false, error: FAILED };
  // A chave publicável é feita para ir ao navegador; quem limita o envio é o token acima.
  return { ok: true, url: config.url, key: config.key, path: data.path, token: data.token };
}

/** Confere que o caminho é de um arquivo da própria empresa. O banco confere de novo. */
async function own(path: string): Promise<{ error: string } | { session: Session }> {
  const session = await getSession();
  if (!session) return { error: NO_SESSION };
  const prefix = `${session.account.companyId}/`;
  if (!path.startsWith(prefix) || path.slice(prefix.length).includes("/")) return { error: FAILED };
  return { session };
}

/** Um link que baixa o arquivo, válido por um minuto. */
export async function fileLink(path: string): Promise<{ ok: true; url: string } | Failure> {
  const current = await own(path);
  if ("error" in current) return { ok: false, error: current.error };
  const { data, error } = await current.session.supabase.storage
    .from(FILES_BUCKET)
    .createSignedUrl(path, 60, { download: fileName(path) });
  if (error) return { ok: false, error: FAILED };
  return { ok: true, url: data.signedUrl };
}

export async function deleteFile(path: string): Promise<{ ok: true } | Failure> {
  const current = await own(path);
  if ("error" in current) return { ok: false, error: current.error };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  const { data, error } = await current.session.supabase.storage.from(FILES_BUCKET).remove([path]);
  if (error || data.length === 0) return { ok: false, error: FAILED };
  revalidatePath("/dashboard/file-manager");
  return { ok: true };
}
