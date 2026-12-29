"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { z } from "zod";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { FEEDBACK_MAX, FEEDBACK_MIN, FEEDBACK_TOPIC_IDS } from "@/lib/feedback";
import { createAdminClient } from "@/lib/supabase/admin";
import { brazilWhatsApp } from "@/lib/whatsapp";

import type { SaveResult } from "./data-actions";
import { getPresentation, getSession } from "./session";

const schema = z
  .object({
    topics: z.array(z.enum(FEEDBACK_TOPIC_IDS)).max(FEEDBACK_TOPIC_IDS.length),
    message: z.string().trim().max(FEEDBACK_MAX),
    /** Só vem quando a pessoa pede para ser chamada. */
    whatsapp: z.string().trim().max(40).optional(),
  })
  .refine((data) => data.topics.length > 0 || data.message.length >= FEEDBACK_MIN);

/** Guarda o que o cliente escreveu. Vale também com a mensalidade atrasada: é um canal com o suporte. */
export async function sendFeedback(input: z.input<typeof schema>): Promise<SaveResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Marque uma opção ou escreva o que você quer contar." };
  const { topics, message, whatsapp } = parsed.data;

  const number = whatsapp === undefined ? "" : brazilWhatsApp(whatsapp);
  if (number === null) return { ok: false, error: "Confira o WhatsApp: DDD e número." };

  const session = await getSession();
  if (!session) return { ok: false, error: "Sua sessão terminou. Entre de novo para enviar." };

  const { error } = await session.supabase
    .from("feedback")
    .insert({ company_id: session.account.companyId, topics: [...new Set(topics)], message, whatsapp: number });
  if (error) return { ok: false, error: "Não consegui enviar. Tente de novo." };
  return { ok: true };
}

const doneSchema = z.object({ id: z.uuid(), done: z.boolean() });

/** Só o administrador: marca como resolvido, ou reabre. */
export async function setFeedbackDone(input: z.input<typeof doneSchema>): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para mudar isso." };

  const parsed = doneSchema.safeParse(input);
  const admin = createAdminClient();
  if (!parsed.success || !admin) return { ok: false, error: "Não consegui salvar. Tente de novo." };
  const { id, done } = parsed.data;

  const saved = await admin
    .from("feedback")
    .update({ done_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  if (saved.error) return { ok: false, error: "Não consegui salvar. Tente de novo." };

  revalidatePath("/dashboard/admin/feedback");
  return { ok: true };
}
