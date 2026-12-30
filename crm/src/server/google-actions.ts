"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { type GoogleService, INTEGRATIONS_PATH, isGoogleService } from "@/lib/google";
import { createAdminClient } from "@/lib/supabase/admin";
import { reportWarning } from "@/server/errors/watch";

import { getOverdueDays, readOnlyMessage } from "./billing/state";
import { dataAdmin } from "./client-project/data";
import type { SaveResult } from "./data-actions";
import { isGoogleReady } from "./google/config";
import { accessTokenFor, removeConnection, storedConnections } from "./google/connections";
import { sendGmail } from "./google/gmail";
import { getSession } from "./session";
import { isSettingsLocked, SETTINGS_LOCKED } from "./settings-lock";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const FAILED = "Não consegui concluir. Tente de novo.";
const INVALID = "Confira o e-mail, o assunto e a mensagem.";
const NOT_CONNECTED = "Conecte o seu Gmail em Integrações antes de enviar.";
const BROKEN = "A ligação com o Gmail caiu. Conecte de novo em Integrações.";
const NOT_SENT = "O Gmail não aceitou o envio. Confira o endereço e tente de novo.";

/** Apaga o acesso guardado de quem entrou. */
export async function disconnectGoogle(service: GoogleService): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if (await isSettingsLocked()) return { ok: false, error: SETTINGS_LOCKED };
  const admin = createAdminClient();
  if (!admin || !isGoogleService(service)) return { ok: false, error: FAILED };
  if (!(await removeConnection(admin, session.account.userId, service))) return { ok: false, error: FAILED };

  revalidatePath(INTEGRATIONS_PATH);
  return { ok: true };
}

const emailSchema = z.object({
  to: z.email().max(320),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(10_000),
});

/** Envia pelo Gmail de quem entrou e anota o que saiu. */
export async function sendEmail(input: z.input<typeof emailSchema>): Promise<SaveResult> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID };

  const session = await getSession();
  if (!session) return { ok: false, error: NO_SESSION };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { ok: false, error: await readOnlyMessage() };
  const admin = createAdminClient();
  if (!admin || !isGoogleReady()) return { ok: false, error: FAILED };

  const { userId, companyId } = session.account;
  const [row] = await storedConnections(admin, "gmail", companyId, userId);
  if (!row) return { ok: false, error: NOT_CONNECTED };

  try {
    const token = await accessTokenFor(admin, row);
    if (!token) return { ok: false, error: BROKEN };
    await sendGmail(token, parsed.data);
  } catch (error) {
    reportWarning("google: gmail", error);
    return { ok: false, error: NOT_SENT };
  }

  const { to, subject, body } = parsed.data;
  const data = await dataAdmin(companyId);
  const logged = await (data ?? admin).from("sent_emails").insert({
    company_id: companyId,
    user_id: userId,
    from_email: row.google_email,
    to_email: to,
    subject,
    body,
  });
  revalidatePath("/dashboard/mail");
  // O e-mail já saiu: um erro no registro não pode parecer que ele não foi.
  return logged.error ? { ok: true, warning: "E-mail enviado, mas não consegui anotar no registro." } : { ok: true };
}
