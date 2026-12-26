// O registro dos e-mails que saíram pelo SIGRA. A empresa só lê; quem grava é o envio.
import type { Session } from "../session";

export async function listSentEmails({ db: supabase }: Session) {
  const { data, error } = await supabase
    .from("sent_emails")
    .select("id, to_email, subject, body, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  // Antes da migração a tabela não existe: a tela mostra o registro vazio.
  if (error) {
    console.error("google: não consegui ler o registro", error.message);
    return [];
  }
  return data.map((row) => ({
    id: row.id,
    to: row.to_email,
    subject: row.subject,
    body: row.body,
    sentAt: row.created_at,
  }));
}
