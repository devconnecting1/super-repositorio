// Arquivos da empresa no Supabase Storage: uma pasta por empresa, com as regras na migração.

export const FILES_BUCKET = "arquivos";
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_NAME = 120;

/** "código.nome-em-base64", porque o caminho não aceita acento nem alguns símbolos. */
export function filePath(companyId: string, id: string, name: string) {
  const trimmed = name.length > MAX_NAME ? `${name.slice(0, MAX_NAME - 8)}${name.slice(-8)}` : name;
  return `${companyId}/${id}.${Buffer.from(trimmed, "utf8").toString("base64url")}`;
}

/** O nome original, a partir da última parte do caminho. */
export function fileName(stored: string) {
  const last = stored.split("/").at(-1) ?? stored;
  const match = last.match(/^[0-9a-f-]{36}\.([A-Za-z0-9_-]+)$/);
  return match ? Buffer.from(match[1], "base64url").toString("utf8") : last;
}
