"use client";

import { useMemo, useSyncExternalStore } from "react";

import { rootUser } from "@/data/users";
import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { useAccount } from "@/lib/account-context.client";
import { getClientCookie } from "@/lib/cookie.client";
import { getLocalStorageValue } from "@/lib/local-storage.client";

// A foto fica só no navegador de quem usa. O nome também, a não ser para quem tem conta.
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

/** Cada conta tem a própria foto neste aparelho. */
function storageKey(userId: string | undefined) {
  return userId ? `${KEY}:${userId}` : KEY;
}

/** Guarda a escolha neste navegador. Devolve false quando ele não deixa salvar. */
export function saveProfile(choice: ProfileChoice, userId?: string): boolean {
  const key = storageKey(userId);
  try {
    if (choice.name || choice.photo) window.localStorage.setItem(key, JSON.stringify(choice));
    else window.localStorage.removeItem(key);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

export function useProfileChoice(): ProfileChoice {
  const key = storageKey(useAccount()?.userId);
  const raw = useSyncExternalStore(
    subscribe,
    () => getLocalStorageValue(key),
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

/** Na visão de cliente, quem ainda não escolheu nome aparece como esta pessoa fictícia. */
const CLIENT_NAME = "Júlia Andrade";

function useDefaultName() {
  const isAdminView = useSyncExternalStore(
    subscribe,
    () => getClientCookie(ADMIN_VIEW_COOKIE) === "admin",
    () => false,
  );
  return isAdminView ? rootUser.name : CLIENT_NAME;
}

function demoEmail(name: string, firstName: string) {
  return name === rootUser.name ? rootUser.email : `${emailName(firstName)}@sigra.example`;
}

/** Quem está usando: os dados da conta; sem conta, o que foi escolhido aqui ou o usuário de exemplo. */
export function useMe(): Me {
  const account = useAccount();
  const { name, photo } = useProfileChoice();
  const defaultName = useDefaultName();
  const displayName = account ? account.name : name || defaultName;
  const [firstName = displayName] = displayName.split(/\s+/);

  return {
    name: displayName,
    firstName,
    email: account ? account.email : demoEmail(displayName, firstName),
    avatar: photo,
  };
}

/** Um nome dos dados de exemplo. O do usuário de exemplo vira o de quem está usando. */
export function usePerson(name: string): { name: string; avatar: string } {
  const me = useMe();
  return name === rootUser.name ? { name: me.name, avatar: me.avatar } : { name, avatar: "" };
}
