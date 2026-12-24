"use client";

import { Badge } from "@blocos/blocks-ui/components/badge";
import { Button } from "@blocos/blocks-ui/components/button";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@blocos/blocks-ui/components/item";

import { PageContainer } from "@/registry/components/page-container/page-container";
import { PageHeader } from "@/registry/components/page-header/page-header";
import { PageSection } from "@/registry/components/page-section/page-section";

const historico = [
  { titulo: "Visita ao Apto 302", quando: "10/03, 10h" },
  { titulo: "Proposta enviada", quando: "08/03" },
  { titulo: "Primeiro contato pelo WhatsApp", quando: "02/03" },
];

export default function Example() {
  return (
    <PageContainer size="default" className="w-full rounded-xl border bg-card py-5">
      <PageHeader
        title="Marina Duarte"
        description="Nova Iguaçu · cliente desde março"
        actions={
          <>
            <Button variant="outline">Editar</Button>
            <Button>Marcar visita</Button>
          </>
        }
      />
      <PageSection title="Interesse">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">Aluguel</Badge>
          <Badge variant="secondary">2 quartos</Badge>
          <Badge variant="secondary">Até R$ 1.800</Badge>
        </div>
      </PageSection>
      <PageSection title="Histórico">
        <ItemGroup className="gap-2">
          {historico.map((evento) => (
            <Item key={evento.titulo} variant="outline" size="sm" role="listitem">
              <ItemContent>
                <ItemTitle>{evento.titulo}</ItemTitle>
                <ItemDescription>{evento.quando}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </PageSection>
    </PageContainer>
  );
}
