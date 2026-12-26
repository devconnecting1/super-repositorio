"use client";

import { useEffect } from "react";

import { useRouter } from "next/navigation";

const EVERY = 30_000;

/** Busca os números de novo a cada 30 segundos, só enquanto a tela está à vista, e ao voltar para ela. */
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refresh, EVERY);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return null;
}
