"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@blocos/blocks-ui/components/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@blocos/blocks-ui/components/tabs";
import { Building2Icon, CalendarIcon, HomeIcon, UsersIcon, WalletIcon } from "lucide-react";
import { useState } from "react";

import { PageBreadcrumbs } from "@/registry/components/page-breadcrumbs/page-breadcrumbs";
import { PageHeader } from "@/registry/components/page-header/page-header";

const telas = [
  { nome: "Início", icone: HomeIcon },
  { nome: "Imóveis", icone: Building2Icon },
  { nome: "Clientes", icone: UsersIcon },
  { nome: "Agenda", icone: CalendarIcon },
  { nome: "Cobranças", icone: WalletIcon },
];

export default function Example() {
  const [tela, setTela] = useState("Imóveis");

  return (
    <SidebarProvider className="min-h-0 w-full overflow-hidden rounded-xl border bg-card">
      <Sidebar collapsible="none" className="hidden w-48 border-r sm:flex">
        <SidebarHeader className="text-sm font-medium">Estúdio Ipê</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {telas.map(({ nome, icone: Icone }) => (
                  <SidebarMenuItem key={nome}>
                    <SidebarMenuButton isActive={tela === nome} onClick={() => setTela(nome)}>
                      <Icone /> {nome}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <div className="flex min-w-0 flex-1 flex-col">
        <PageBreadcrumbs items={[{ label: "Estúdio Ipê", href: "#" }, { label: tela }]} />
        <div className="flex flex-col gap-4 p-4">
          <PageHeader
            title={tela}
            description="Exemplo de estrutura de um painel."
            actions={<Button size="sm">Novo</Button>}
          />
          <Tabs defaultValue="ativos">
            <TabsList variant="line" aria-label="Situação">
              <TabsTrigger value="ativos">Ativos</TabsTrigger>
              <TabsTrigger value="arquivados">Arquivados</TabsTrigger>
            </TabsList>
            <TabsContent
              value="ativos"
              className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground"
            >
              O conteúdo de {tela.toLowerCase()} entra aqui.
            </TabsContent>
            <TabsContent
              value="arquivados"
              className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground"
            >
              Nada arquivado.
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </SidebarProvider>
  );
}
