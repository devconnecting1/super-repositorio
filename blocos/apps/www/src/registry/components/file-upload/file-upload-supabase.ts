import type { SupabaseClient } from "@supabase/supabase-js";

import type { UploadHandler } from "./file-upload";

/** O Storage recusa acentos e alguns símbolos no nome do arquivo. */
function safeName(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\w.-]+/g, "-")
    .slice(-100);
}

/**
 * Envia para um bucket do Supabase Storage. O bucket precisa de uma política que permita o envio.
 * O Supabase não informa a porcentagem do envio, então a barra fica sem andamento.
 *
 * `<FileUpload onUpload={supabaseUpload(supabase, "documentos", { folder: userId })} />`
 */
export function supabaseUpload(
  client: SupabaseClient,
  bucket: string,
  { folder = "", onStored }: { folder?: string; onStored?: (path: string, file: File) => void } = {},
): UploadHandler {
  return async (file, { signal }) => {
    const path = [folder, `${crypto.randomUUID()}-${safeName(file.name)}`].filter(Boolean).join("/");
    const { error } = await client.storage
      .from(bucket)
      .upload(path, file, { contentType: file.type || "application/octet-stream" });
    if (error) throw new Error(error.message);
    // Cancelado durante o envio: apaga o que acabou de subir (pede política de exclusão no bucket).
    if (signal.aborted) {
      await client.storage.from(bucket).remove([path]);
      return;
    }
    onStored?.(path, file);
  };
}
