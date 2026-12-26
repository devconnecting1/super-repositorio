"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { READ_ONLY_AFTER_DAYS } from "@/lib/billing";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, PHOTOS_BUCKET, type Photo } from "@/lib/photos";
import { storageRefusal } from "@/lib/storage";
import { supabaseConfig } from "@/lib/supabase/config";
import { youtubeLink } from "@/lib/video";

import { getOverdueDays, readOnlyMessage } from "./billing/state";
import type { SaveResult } from "./data-actions";
import { signedUrls } from "./photos";
import { getSession, type Session } from "./session";
import { getStorageUsage } from "./storage";
import { randomUUID } from "node:crypto";

const NO_SESSION = "Sua sessão terminou. Entre de novo.";
const FAILED = "Não consegui concluir. Tente de novo.";
const full = (limit: number) => `Cada imóvel guarda até ${limit} fotos no seu plano.`;
const NO_VIDEO = "O vídeo vem a partir do plano Profissional. Para mudar de plano, fale pelo WhatsApp.";
const SCREEN = "/dashboard/imoveis";

type Failure = { ok: false; error: string };

export type PhotoTicket = { ok: true; url: string; key: string; path: string; token: string } | Failure;
export type PhotoList =
  { ok: true; photos: Photo[]; limit: number; video: { allowed: boolean; link: string | null } } | Failure;

const id = z.uuid();

/** Quem entrou, se a conta pode gravar. */
async function writer(): Promise<{ session: Session } | { error: string }> {
  const session = await getSession();
  if (!session) return { error: NO_SESSION };
  if ((await getOverdueDays()) >= READ_ONLY_AFTER_DAYS) return { error: await readOnlyMessage() };
  return { session };
}

/** Quantas fotos cabem em cada imóvel desta empresa, e se o plano tem vídeo. */
async function mediaLimits({ supabase }: Session) {
  const { data } = await supabase.rpc("media_limits").maybeSingle();
  return { photos: Math.min(data?.photos ?? MAX_PHOTOS, MAX_PHOTOS), video: data?.video ?? false };
}

/** As fotos do imóvel, na ordem: a primeira é a capa. O banco só devolve as da própria empresa. */
async function photosOf({ supabase }: Session, recordId: string) {
  return supabase
    .from("record_photos")
    .select("id, path, position")
    .eq("record_id", recordId)
    .order("position")
    .order("created_at")
    .order("id");
}

export async function listPhotos(recordId: string): Promise<PhotoList> {
  const session = await getSession();
  if (!session || !id.safeParse(recordId).success) return { ok: false, error: NO_SESSION };

  const [{ data, error }, limits, record] = await Promise.all([
    photosOf(session, recordId),
    mediaLimits(session),
    session.supabase.from("records").select("video_url").eq("id", recordId).maybeSingle(),
  ]);
  if (error) return { ok: false, error: FAILED };
  const urls = await signedUrls(
    session,
    data.map((row) => row.path),
  );
  return {
    ok: true,
    photos: data.map((row, index) => ({ id: row.id, url: urls[index] })),
    limit: limits.photos,
    video: { allowed: limits.video, link: record.data?.video_url ?? null },
  };
}

const prepareSchema = z.object({ recordId: id, size: z.number().int().min(1).max(MAX_PHOTO_BYTES) });

/** Autoriza o envio de uma foto direto do navegador para a pasta do imóvel. */
export async function preparePhoto(input: z.input<typeof prepareSchema>): Promise<PhotoTicket> {
  const parsed = prepareSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILED };
  const current = await writer();
  if ("error" in current) return { ok: false, error: current.error };
  const config = supabaseConfig();
  if (!config) return { ok: false, error: NO_SESSION };

  const { session } = current;
  const { recordId } = parsed.data;
  const record = await session.supabase
    .from("records")
    .select("id")
    .eq("id", recordId)
    .eq("kind", "imoveis")
    .maybeSingle();
  if (!record.data) return { ok: false, error: FAILED };
  const photos = await photosOf(session, recordId);
  if (photos.error) return { ok: false, error: FAILED };
  const limit = (await mediaLimits(session)).photos;
  if (photos.data.length >= limit) return { ok: false, error: full(limit) };

  const noRoom = storageRefusal(await getStorageUsage(session), parsed.data.size);
  if (noRoom) return { ok: false, error: noRoom };

  const path = `${session.account.companyId}/${recordId}/${randomUUID()}.jpg`;
  const { data, error } = await session.supabase.storage.from(PHOTOS_BUCKET).createSignedUploadUrl(path);
  if (error) return { ok: false, error: FAILED };
  // A chave publicável é feita para ir ao navegador; quem limita o envio é o token acima.
  return { ok: true, url: config.url, key: config.key, path: data.path, token: data.token };
}

const addSchema = z.object({ recordId: id, path: z.string().max(200) });

/** Anota a foto enviada no imóvel. Entra no fim da fila. */
export async function addPhoto(input: z.input<typeof addSchema>): Promise<SaveResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILED };
  const current = await writer();
  if ("error" in current) return { ok: false, error: current.error };

  const { session } = current;
  const { recordId, path } = parsed.data;
  const { companyId } = session.account;
  if (!path.startsWith(`${companyId}/${recordId}/`)) return { ok: false, error: FAILED };

  const photos = await photosOf(session, recordId);
  if (photos.error) return { ok: false, error: FAILED };
  const limit = (await mediaLimits(session)).photos;
  const atLimit = photos.data.length >= limit;
  const last = photos.data.at(-1)?.position ?? -1;
  const added = atLimit
    ? null
    : await session.supabase
        .from("record_photos")
        .insert({ company_id: companyId, record_id: recordId, path, position: last + 1 });
  if (!added || added.error) {
    // Sem o registro, o arquivo enviado sobraria no depósito sem aparecer em lugar nenhum.
    await session.supabase.storage.from(PHOTOS_BUCKET).remove([path]);
    return { ok: false, error: atLimit ? full(limit) : FAILED };
  }

  revalidatePath(SCREEN);
  return { ok: true };
}

/** Passa a foto para a frente: é a que aparece na lista. */
export async function setCover(photoId: string): Promise<SaveResult> {
  if (!id.safeParse(photoId).success) return { ok: false, error: FAILED };
  const current = await writer();
  if ("error" in current) return { ok: false, error: current.error };

  const { supabase } = current.session;
  const photo = await supabase.from("record_photos").select("record_id").eq("id", photoId).maybeSingle();
  if (!photo.data) return { ok: false, error: FAILED };
  const photos = await photosOf(current.session, photo.data.record_id);
  if (photos.error) return { ok: false, error: FAILED };
  const first = photos.data[0]?.position ?? 0;
  const { error } = await supabase
    .from("record_photos")
    .update({ position: first - 1 })
    .eq("id", photoId);
  if (error) return { ok: false, error: FAILED };

  revalidatePath(SCREEN);
  return { ok: true };
}

export async function deletePhoto(photoId: string): Promise<SaveResult> {
  if (!id.safeParse(photoId).success) return { ok: false, error: FAILED };
  const current = await writer();
  if ("error" in current) return { ok: false, error: current.error };

  const { supabase } = current.session;
  const { data, error } = await supabase.from("record_photos").delete().eq("id", photoId).select("path");
  if (error || data.length === 0) return { ok: false, error: FAILED };
  const removed = await supabase.storage.from(PHOTOS_BUCKET).remove([data[0].path]);
  if (removed.error) console.error("fotos: não consegui apagar o arquivo", removed.error.message);

  revalidatePath(SCREEN);
  return { ok: true };
}

const videoSchema = z.object({ recordId: id, link: z.string().max(200) });

/** Guarda o link do vídeo do imóvel. Vazio tira o vídeo. */
export async function saveVideo(input: z.input<typeof videoSchema>): Promise<SaveResult> {
  const parsed = videoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FAILED };
  const current = await writer();
  if ("error" in current) return { ok: false, error: current.error };

  const { session } = current;
  const text = parsed.data.link.trim();
  const link = text ? youtubeLink(text) : null;
  if (text && !link) return { ok: false, error: "Cole o link de um vídeo do YouTube." };
  if (link && !(await mediaLimits(session)).video) return { ok: false, error: NO_VIDEO };

  const { data, error } = await session.supabase
    .from("records")
    .update({ video_url: link })
    .eq("id", parsed.data.recordId)
    .eq("kind", "imoveis")
    .select("id");
  if (error || data.length === 0) return { ok: false, error: FAILED };

  revalidatePath(SCREEN);
  return { ok: true };
}
