"use client";

import { InfiniteList, type ListPage } from "./infinite-list";

const nomes = ["Marina", "Rafael", "Juliana", "Caio", "Priscila", "Diego", "Tainá", "Vinícius"];
const sobrenomes = ["Duarte", "Nunes", "Peçanha", "Ferraz", "Amorim", "Sampaio"];

const clientes = Array.from({ length: 48 }, (_, indice) => ({
  id: indice + 1,
  nome: `${nomes[indice % nomes.length]} ${sobrenomes[Math.floor(indice / nomes.length) % sobrenomes.length]}`,
}));

/** Página de mentira, no lugar de uma consulta ao banco. */
const buscar = (de: number, ate: number) =>
  new Promise<ListPage<(typeof clientes)[number]>>((resolve) =>
    setTimeout(() => resolve({ data: clientes.slice(de, ate + 1), error: null }), 500),
  );

export default function Example() {
  return (
    <InfiniteList
      label="Clientes"
      pageSize={12}
      loadPage={buscar}
      getKey={(cliente) => cliente.id}
      renderItem={(cliente) => (
        <span className="flex justify-between gap-3">
          {cliente.nome} <span className="text-muted-foreground tabular-nums">#{cliente.id}</span>
        </span>
      )}
    />
  );
}
