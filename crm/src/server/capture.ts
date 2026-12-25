// Leitura do link de captação: o da própria empresa, no painel, e o de quem abre o endereço, sem login.
import type { Segment, SegmentId } from "@/data/segments";
import { CAPTURE_TOKEN, type CaptureLink } from "@/lib/capture";
import { companySegment, namesSchema, STAGE_LIMITS } from "@/lib/pipeline";
import { createAdminClient } from "@/lib/supabase/admin";

import { getSession } from "./session";

/** O link da empresa de quem entrou. null é sem conta, ou ainda sem link. */
export async function getCaptureLink(): Promise<CaptureLink | null> {
  const session = await getSession();
  if (!session) return null;

  const link = await session.supabase
    .from("capture_links")
    .select("token, active")
    .eq("company_id", session.account.companyId)
    .maybeSingle();
  // Uma falha aqui não pode derrubar a lista de clientes.
  if (link.error) console.error("captação: não consegui ler o link", link.error.message);
  return link.data ?? null;
}

export interface CaptureTarget {
  companyId: string;
  company: string;
  segment: Segment;
}

/** A empresa dona de um link ligado. */
export async function findCapture(token: string): Promise<CaptureTarget | null> {
  const admin = createAdminClient();
  if (!admin || !CAPTURE_TOKEN.test(token)) return null;

  const link = await admin.from("capture_links").select("company_id, active").eq("token", token).maybeSingle();
  if (link.error) throw new Error(link.error.message);
  if (!link.data?.active) return null;

  const company = await admin.from("companies").select("*").eq("id", link.data.company_id).maybeSingle();
  if (company.error) throw new Error(company.error.message);
  if (!company.data) return null;

  return {
    companyId: link.data.company_id,
    company: company.data.name,
    // Quem chega entra na primeira etapa da empresa.
    segment: companySegment(company.data.segment as SegmentId, {
      stages: namesSchema(STAGE_LIMITS).safeParse(company.data.stages).data,
    }),
  };
}
