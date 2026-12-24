"use client";

import { useRef } from "react";

import { TableOfContents, type TocItem } from "./table-of-contents";

const secoes: TocItem[] = [
  { id: "ajuda-inicio", title: "Primeiros passos" },
  { id: "ajuda-clientes", title: "Cadastrar clientes" },
  { id: "ajuda-planilha", title: "Importar planilha", level: 3 },
  { id: "ajuda-cobrancas", title: "Cobranças" },
];

export default function Example() {
  const area = useRef<HTMLDivElement>(null);

  return (
    <div className="grid gap-6 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_12rem]">
      <div ref={area} tabIndex={0} aria-label="Texto de ajuda" className="h-64 overflow-y-auto pr-2 text-sm">
        {secoes.map((secao) => (
          <section key={secao.id} className="pb-10">
            <h2 id={secao.id} className="mb-2 font-medium">
              {secao.title}
            </h2>
            <p className="text-muted-foreground">
              Este é um texto de exemplo sobre {secao.title.toLowerCase()}. Role a área para ver o marcador ao lado
              acompanhar a leitura.
            </p>
          </section>
        ))}
        <div aria-hidden="true" className="h-40" />
      </div>
      <TableOfContents items={secoes} rootRef={area} className="order-first sm:order-none" />
    </div>
  );
}
