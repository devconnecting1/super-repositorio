"use client";

import { setValueToCookie } from "@/server/server-actions";

import { getClientCookie, setClientCookie } from "../cookie.client";
import { setLocalStorageValue } from "../local-storage.client";
import { applyPreference } from "./preference-runtime";
import {
  getPreferencePersistence,
  PREFERENCE_KEYS,
  type PreferenceKey,
  type PreferencePersistence,
  type PreferenceValueMap,
  parsePreference,
} from "./preferences-config";

/** Por quantos dias a escolha fica no aparelho. Cada visita começa o prazo de novo. */
const PREFERENCE_COOKIE_DAYS = 365;

async function persistByMode(mode: PreferencePersistence, key: string, value: string): Promise<void> {
  switch (mode) {
    case "none":
      return;

    case "client-cookie":
      setClientCookie(key, value, PREFERENCE_COOKIE_DAYS);
      return;

    case "server-cookie":
      await setValueToCookie(key, value);
      return;

    case "localStorage":
      setLocalStorageValue(key, value);
      return;
  }
}

export function persistPreference<K extends PreferenceKey>(key: K, value: PreferenceValueMap[K]): Promise<void> {
  return persistByMode(getPreferencePersistence(key), key, value);
}

/** Reaplica na tela o que está salvo e renova o prazo, para a escolha não sumir de quem continua usando. */
export function restorePreferences(): void {
  for (const key of PREFERENCE_KEYS) {
    const saved = getClientCookie(key);
    if (!saved) continue;

    const value = parsePreference(key, saved);
    applyPreference(key, value);
    void persistPreference(key, value);
  }
}
