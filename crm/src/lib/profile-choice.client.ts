"use client";

import { useMemo, useSyncExternalStore } from "react";

import { rootUser } from "@/data/users";
import { getLocalStorageValue } from "@/lib/local-storage.client";

// Nome e foto ficam só no navegador de quem usa: esta demonstração não tem banco de dados.
const KEY = "sigra-perfil";
const CHANGED = "sigra-perfil-changed";

export interface ProfileChoice {
  name: string;
  photo: string;
}

export interface Me {
  name: string;
  firstName: string;
  email: string;
  avatar: string;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function parseChoice(raw: string | null): ProfileChoice {
  const empty = { name: "", photo: "" };
  if (!raw) return empty;

  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return empty;

    const { name, photo } = value as Record<string, unknown>;
    return {
      name: typeof name === "string" ? name.trim() : "",
      photo: typeof photo === "string" && photo.startsWith("data:image/") ? photo : "",
    };
  } catch {
    // Algo que não é JSON: vale o usuário de exemplo.
    return empty;
  }
}

/** Guarda a escolha neste navegador. Devolve false quando ele não deixa salvar. */
export function saveProfile(choice: ProfileChoice): boolean {
  try {
    if (choice.name || choice.photo) window.localStorage.setItem(KEY, JSON.stringify(choice));
    else window.localStorage.removeItem(KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

export function useProfileChoice(): ProfileChoice {
  const raw = useSyncExternalStore(
    subscribe,
    () => getLocalStorageValue(KEY),
    () => null,
  );
  return useMemo(() => parseChoice(raw), [raw]);
}

function emailName(firstName: string) {
  const plain = firstName
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return plain || "voce";
}

/** Quem está usando: o nome e a foto escolhidos aqui, ou o usuário de exemplo. */
export function useMe(): Me {
  const { name, photo } = useProfileChoice();
  const displayName = name || rootUser.name;
  const [firstName = displayName] = displayName.split(/\s+/);

  return {
    name: displayName,
    firstName,
    email: name ? `${emailName(firstName)}@sigra.example` : rootUser.email,
    avatar: photo,
  };
}

/** Um nome dos dados de exemplo. O do usuário de exemplo vira o de quem está usando. */
export function usePerson(name: string): { name: string; avatar: string } {
  const me = useMe();
  return name === rootUser.name ? { name: me.name, avatar: me.avatar } : { name, avatar: "" };
}
