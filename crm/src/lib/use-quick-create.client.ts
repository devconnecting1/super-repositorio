"use client";

import { useEffect, useEffectEvent } from "react";

import { useSearchParams } from "next/navigation";

/** Abre o formulário quando a pessoa chega pelo "Criar rápido" (?novo=...). */
export function useQuickCreate(open: () => void) {
  const request = useSearchParams().get("novo");
  const onRequest = useEffectEvent(open);

  useEffect(() => {
    if (request) onRequest();
  }, [request]);
}
