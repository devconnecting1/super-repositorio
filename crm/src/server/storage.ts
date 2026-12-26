import type { StorageUsage } from "@/lib/storage";

import type { Session } from "./session";

/** Quanto a empresa usa e pode usar, ou null quando não há limite (ou o banco ainda não conta). */
export async function getStorageUsage({ supabase }: Session): Promise<StorageUsage | null> {
  const { data, error } = await supabase.rpc("storage_usage").maybeSingle();
  if (error || !data || data.total === null) return null;
  return { used: data.used, total: data.total };
}
