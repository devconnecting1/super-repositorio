"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@blocos/blocks-ui/components/sidebar";
import { CalendarIcon, HomeIcon, UsersIcon, WalletIcon } from "lucide-react";

const itens = [
  { nome: "Início", icone: HomeIcon },
  { nome: "Clientes", icone: UsersIcon },
  { nome: "Agenda", icone: CalendarIcon },
  { nome: "Cobranças", icone: WalletIcon },
];

export default function Example() {
  return (
    <SidebarProvider className="min-h-0 justify-center">
      <Sidebar collapsible="none" className="h-72 rounded-lg border">
        <SidebarHeader className="text-sm font-medium">Estúdio Ipê</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {itens.map(({ nome, icone: Icone }, indice) => (
                  <SidebarMenuItem key={nome}>
                    <SidebarMenuButton isActive={indice === 1}>
                      <Icone /> {nome}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}
