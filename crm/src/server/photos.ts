// Leitura das fotos dos imóveis. Os links valem por uma hora; a tela é refeita depois de cada mudança.
import { type Covers, PHOTOS_BUCKET } from "@/lib/photos";

import { getSession, type Session } from "./session";

const HOUR = 3600;
const PAGE = 1000;
/** Quantos links de cada vez, para o pedido não ficar grande demais. */
const BATCH = 100;

/** Um link para cada caminho, na mesma ordem; "" quando não deu. */
export async function signedUrls({ supabase }: Session, paths: string[]) {
  const urls: string[] = [];
  for (let from = 0; from < paths.length; from += BATCH) {
    const chunk = paths.slice(from, from + BATCH);
    const { data } = await supabase.storage.from(PHOTOS_BUCKET).createSignedUrls(chunk, HOUR);
    urls.push(...chunk.map((_, index) => data?.[index]?.signedUrl ?? ""));
  }
  return urls;
}

/** A capa e a quantidade de fotos de cada imóvel. null fora de uma conta. */
export async function listCovers(): Promise<Covers | null> {
  const session = await getSession();
  if (!session) return null;

  const found = new Map<string, { path: string; count: number }>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await session.supabase
      .from("record_photos")
      .select("record_id, path")
      .order("position")
      .order("created_at")
      .order("id")
      .range(from, from + PAGE - 1);
    // Sem a tabela (migração ainda não aplicada) ou com erro, a lista aparece sem fotos.
    if (error) return null;
    for (const { record_id, path } of data) {
      const current = found.get(record_id);
      if (current) current.count += 1;
      else found.set(record_id, { path, count: 1 });
    }
    if (data.length < PAGE) break;
  }

  const entries = [...found];
  const urls = await signedUrls(
    session,
    entries.map(([, photo]) => photo.path),
  );
  return Object.fromEntries(entries.map(([record, { count }], index) => [record, { url: urls[index], count }]));
}
