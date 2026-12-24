"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@blocos/blocks-ui/components/empty";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { CalendarIcon, SearchXIcon, UsersIcon } from "lucide-react";
import { useState } from "react";

import { ErrorDisplay } from "@/registry/components/error-display/error-display";

export default function Example() {
  const [tentando, setTentando] = useState(false);

  return (
    <div className="grid w-full gap-4 lg:grid-cols-2">
      <Empty className="border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UsersIcon />
          </EmptyMedia>
          <EmptyTitle>Nenhum cliente ainda</EmptyTitle>
          <EmptyDescription>Cadastre o primeiro ou traga a sua planilha.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center gap-2">
          <Button>Cadastrar cliente</Button>
          <Button variant="outline">Importar planilha</Button>
        </EmptyContent>
      </Empty>
      <Empty className="border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>Nada com esses filtros</EmptyTitle>
          <EmptyDescription>Há 12 imóveis fora deles.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline">Limpar filtros</Button>
        </EmptyContent>
      </Empty>
      <Empty className="border border-dashed bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarIcon />
          </EmptyMedia>
          <EmptyTitle>Dia livre</EmptyTitle>
          <EmptyDescription>Nenhuma visita marcada para hoje.</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <ErrorDisplay
        title="Não deu para carregar as cobranças"
        message="Sem resposta do servidor. Seus dados continuam salvos."
        onRetry={() => {
          setTentando(true);
          setTimeout(() => setTentando(false), 1200);
        }}
      />
      {tentando && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-label="Carregando" /> Buscando de novo
        </p>
      )}
    </div>
  );
}
