// A chave PIX que recebe as mensalidades. Quem a cadastra é o desenvolvedor, na própria conta, em Recebimento. Sem
// ela, a assinatura fica fechada e nada é cobrado. Os preços ficam em src/lib/plans.ts.
import { cache } from "react";

import { DEVELOPER_SEGMENT } from "@/data/segments";
import type { PixAccount } from "@/lib/pix";
import { createAdminClient } from "@/lib/supabase/admin";
import { dataAdmin } from "@/server/client-project/data";

export const sigraPix = cache(async (): Promise<PixAccount | null> => {
  const admin = createAdminClient();
  if (!admin) return null;
  try {
    const developers = await admin.from("companies").select("id").eq("segment", DEVELOPER_SEGMENT).order("created_at");
    for (const { id } of developers.data ?? []) {
      const data = await dataAdmin(id);
      const found = await data?.from("pix_keys").select("kind, key, holder, city").eq("company_id", id).maybeSingle();
      if (found?.data) return found.data;
    }
  } catch (error) {
    console.error("assinatura: não consegui ler a chave PIX", error instanceof Error ? error.message : error);
  }
  return null;
});
