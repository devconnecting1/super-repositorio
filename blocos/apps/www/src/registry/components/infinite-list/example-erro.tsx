"use client";

import { useRef } from "react";
import { InfiniteList, type ListPage } from "./infinite-list";

export default function Example() {
  const tentativas = useRef(0);

  /** Falha na primeira vez, para mostrar o botão de tentar de novo. */
  const buscar = () =>
    new Promise<ListPage<string>>((resolve) =>
      setTimeout(() => {
        tentativas.current += 1;
        resolve(
          tentativas.current === 1
            ? { data: null, error: { message: "sem conexão" } }
            : { data: ["Visita confirmada", "Proposta enviada", "Contrato assinado"], error: null },
        );
      }, 500),
    );

  return (
    <InfiniteList
      label="Histórico do cliente"
      className="h-56"
      loadPage={buscar}
      getKey={(item) => item}
      renderItem={(item) => item}
    />
  );
}
