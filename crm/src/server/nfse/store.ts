// Grava as notas com a chave secreta. Todas as linhas levam a empresa de quem entrou.
import type { SupabaseAdmin } from "@/lib/supabase/admin";

import type { NoteStore } from "./emit";

/** Erro do Postgres quando a cobrança já tem uma nota valendo. */
const DUPLICATE = "23505";

export function noteStore(admin: SupabaseAdmin, companyId: string): NoteStore {
  return {
    async reserve({ chargeId, issueDate, ...note }) {
      const { data, error } = await admin
        .from("nfse_notes")
        .insert({ ...note, charge_id: chargeId, issue_date: issueDate, company_id: companyId })
        .select("id")
        .single();
      if (error?.code === DUPLICATE) return null;
      if (error) throw new Error(error.message);
      return data.id;
    },
    async update(id, { asaasInvoiceId, validationCode, pdfUrl, xmlUrl, ...patch }) {
      const { error } = await admin
        .from("nfse_notes")
        .update({
          ...patch,
          ...(asaasInvoiceId !== undefined && { asaas_invoice_id: asaasInvoiceId }),
          ...(validationCode !== undefined && { validation_code: validationCode }),
          ...(pdfUrl !== undefined && { pdf_url: pdfUrl }),
          ...(xmlUrl !== undefined && { xml_url: xmlUrl }),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("company_id", companyId);
      if (error) throw new Error(error.message);
    },
  };
}
