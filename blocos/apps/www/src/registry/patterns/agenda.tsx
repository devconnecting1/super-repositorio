"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";
import { Calendar } from "@blocos/blocks-ui/components/calendar";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@blocos/blocks-ui/components/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@blocos/blocks-ui/components/item";
import { useState } from "react";
import { ptBR } from "react-day-picker/locale";

const visitas: Record<string, { hora: string; cliente: string; onde: string; confirmada: boolean }[]> = {
  "2027-2-11": [
    { hora: "09:00", cliente: "Rafael Nunes", onde: "Loja 2, Centro", confirmada: true },
    { hora: "14:30", cliente: "Juliana Peçanha", onde: "Casa 7, Acácias", confirmada: false },
  ],
  "2027-2-12": [{ hora: "10:00", cliente: "Marina Duarte", onde: "Apto 302, Jatobá", confirmada: true }],
};

export default function Example() {
  const [dia, setDia] = useState<Date>(new Date(2027, 2, 11));
  const chave = `${dia.getFullYear()}-${dia.getMonth()}-${dia.getDate()}`;
  const lista = visitas[chave] ?? [];
  const nome = dia.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="grid w-full gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
      <Calendar
        mode="single"
        required
        locale={ptBR}
        selected={dia}
        onSelect={setDia}
        defaultMonth={dia}
        modifiers={{ comVisita: [new Date(2027, 2, 11), new Date(2027, 2, 12)] }}
        modifiersClassNames={{ comVisita: "font-semibold underline underline-offset-4" }}
        className="self-start justify-self-center rounded-xl border bg-card"
      />
      <section aria-label="Visitas do dia" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium first-letter:uppercase" suppressHydrationWarning>
            {nome}
          </h3>
          <Button size="sm">Nova visita</Button>
        </div>
        {lista.length === 0 ? (
          <Empty className="border border-dashed bg-card">
            <EmptyHeader>
              <EmptyTitle>Dia livre</EmptyTitle>
              <EmptyDescription>Os dias sublinhados têm visitas.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="gap-2">
            {lista.map((visita) => (
              <Item key={visita.hora} variant="outline" className="bg-card" role="listitem">
                <ItemContent>
                  <ItemTitle>
                    <span className="tabular-nums">{visita.hora}</span> {visita.cliente}
                  </ItemTitle>
                  <ItemDescription>{visita.onde}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge variant={visita.confirmada ? "secondary" : "outline"}>
                    {visita.confirmada ? "Confirmada" : "A confirmar"}
                  </Badge>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        )}
      </section>
    </div>
  );
}
