"use client";

import { useMemo, useSyncExternalStore } from "react";

import type { Segment, SegmentId } from "@/data/segments";
import { SEGMENT_COOKIE, TEAM_COOKIE } from "@/lib/access";
import { useAccount } from "@/lib/account-context.client";
import { deleteClientCookie, setClientCookie } from "@/lib/cookie.client";
import { getLocalStorageValue, setLocalStorageValue } from "@/lib/local-storage.client";
import { companySegment } from "@/lib/pipeline";

// Sem conta, o segmento e o tamanho da equipe ficam só no navegador; com conta, valem os da empresa.
// A cópia em cookie é para o servidor saber quais módulos liberar.
const KEY = "sigra-ramo";
const TEAM_KEY = "sigra-equipe";
const CHANGED = "sigra-ramo-changed";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function writeCookie(name: string, value: string) {
  if (value) setClientCookie(name, value, 365);
  else deleteClientCookie(name);
}

function save(key: string, cookie: string, value: string) {
  setLocalStorageValue(key, value);
  writeCookie(cookie, value);
  window.dispatchEvent(new Event(CHANGED));
}

export function saveSegment(id: SegmentId | null) {
  save(KEY, SEGMENT_COOKIE, id ?? "");
}

export function saveTeamSize(teamSize: string | null) {
  save(TEAM_KEY, TEAM_COOKIE, teamSize ?? "");
}

/** Copia para o navegador o segmento da empresa de quem entrou. */
export function rememberChoice(segment: SegmentId, teamSize: string | null) {
  saveSegment(segment);
  saveTeamSize(teamSize);
}

/** Quem escolheu o segmento antes de existir o cookie passa a ter os dois iguais. */
export function syncChoiceCookies() {
  writeCookie(SEGMENT_COOKIE, getLocalStorageValue(KEY) ?? "");
  writeCookie(TEAM_COOKIE, getLocalStorageValue(TEAM_KEY) ?? "");
}

function useStored(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => getLocalStorageValue(key),
    () => null,
  );
}

/** O segmento da empresa; sem conta, o deste navegador. Sem escolha vale "Outro". */
export function useSegment(): Segment {
  const account = useAccount();
  const stored = useStored(KEY);
  const id = account?.segment ?? (stored as SegmentId | null);
  const stages = account?.stages;
  const origins = account?.origins;
  return useMemo(() => companySegment(id, { stages, origins }), [id, stages, origins]);
}

export function useTeamSize(): string | null {
  const account = useAccount();
  const teamSize = useStored(TEAM_KEY);
  if (account) return account.teamSize;
  return teamSize === "" ? null : teamSize;
}
