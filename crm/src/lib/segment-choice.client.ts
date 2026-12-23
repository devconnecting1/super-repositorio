"use client";

import { useSyncExternalStore } from "react";

import { findSegment, type Segment, type SegmentId } from "@/data/segments";
import { getLocalStorageValue, setLocalStorageValue } from "@/lib/local-storage.client";

// O ramo escolhido fica só no navegador de quem usa: esta demonstração não tem banco de dados.
const KEY = "sigra-ramo";
const CHANGED = "sigra-ramo-changed";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function saveSegment(id: SegmentId | null) {
  setLocalStorageValue(KEY, id ?? "");
  window.dispatchEvent(new Event(CHANGED));
}

/** O ramo guardado neste navegador. Sem escolha, e no servidor, vale "Outro". */
export function useSegment(): Segment {
  const id = useSyncExternalStore(
    subscribe,
    () => getLocalStorageValue(KEY),
    () => null,
  );
  return findSegment(id as SegmentId | null);
}
