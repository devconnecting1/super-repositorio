// O que os clientes mandaram. Só a visão de administrador chama: lê todas as empresas com a chave secreta.
import type { FeedbackTopic } from "@/lib/feedback";
import { createAdminClient } from "@/lib/supabase/admin";

export interface FeedbackItem {
  id: string;
  topics: FeedbackTopic[];
  message: string;
  /** Vazio quando a pessoa não pediu para ser chamada. */
  whatsapp: string;
  sentAt: string;
  done: boolean;
  company: string;
  person: string;
  email: string;
}

export async function listFeedback(): Promise<FeedbackItem[] | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const feedback = await admin
    .from("feedback")
    .select("id, company_id, user_id, topics, message, whatsapp, done_at, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (feedback.error) throw new Error(feedback.error.message);
  const rows = feedback.data ?? [];
  if (rows.length === 0) return [];

  const [companies, members] = await Promise.all([
    admin
      .from("companies")
      .select("id, name")
      .in("id", [...new Set(rows.map((row) => row.company_id))]),
    admin
      .from("company_members")
      .select("user_id, name, email")
      .in("user_id", [...new Set(rows.map((row) => row.user_id))]),
  ]);
  const failed = companies.error ?? members.error;
  if (failed) throw new Error(failed.message);

  return rows.map((row) => {
    const member = members.data?.find((item) => item.user_id === row.user_id);
    return {
      id: row.id,
      topics: row.topics,
      message: row.message,
      whatsapp: row.whatsapp,
      sentAt: row.created_at,
      done: row.done_at !== null,
      company: companies.data?.find((item) => item.id === row.company_id)?.name ?? "Empresa sem nome",
      person: member?.name ?? "",
      email: member?.email ?? "",
    };
  });
}
