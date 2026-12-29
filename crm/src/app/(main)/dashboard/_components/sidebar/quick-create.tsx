"use client";

import { useRouter } from "next/navigation";

import { PlusCircleIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { MODULES } from "@/data/modules";
import { clientMenu } from "@/lib/access";
import { useAccount } from "@/lib/account-context.client";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";

/** O que dá para criar em cada tela de módulo. O de clientes leva o nome que o segmento usa. */
const CREATE_LABELS: Record<string, string> = {
  "/dashboard/cobrancas": "Nova cobrança",
  "/dashboard/cardapio": "Novo item do cardápio",
  "/dashboard/servicos": "Novo serviço",
  "/dashboard/planos": "Novo plano",
  "/dashboard/pedidos": "Novo pedido",
  "/dashboard/orcamentos": "Novo orçamento",
  "/dashboard/ordens": "Nova ordem de serviço",
  "/dashboard/chamados": "Novo chamado",
  "/dashboard/atendimentos": "Novo atendimento",
  "/dashboard/visitas": "Nova visita",
  "/dashboard/matriculas": "Nova matrícula",
  "/dashboard/turmas": "Nova turma",
  "/dashboard/processos": "Novo processo",
  "/dashboard/prazos": "Novo prazo",
  "/dashboard/imoveis": "Novo imóvel",
  "/dashboard/contratos": "Novo contrato",
};

export function QuickCreate() {
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const segment = useSegment();
  const teamSize = useTeamSize();
  const account = useAccount();
  const menu = clientMenu(segment, teamSize, account?.hiddenModules, account?.products);
  const labels: Record<string, string> = { ...CREATE_LABELS, "/dashboard/clientes": `Novo ${segment.contact}` };

  // Só o que o segmento usa, na ordem do menu.
  const urls = [...menu.core, ...menu.extras].map((item) => MODULES[item]?.url ?? "");
  const options = urls.filter((url) => url in labels);
  // O segmento do desenvolvedor só mostra números: não há o que criar.
  if (options.length === 0) return null;

  function create(url: string) {
    setOpenMobile(false);
    // O número muda a cada clique, para o formulário abrir de novo na mesma tela.
    router.push(`${url}?novo=${Date.now()}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          tooltip="Criar rápido"
          className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground min-w-8 duration-200 ease-linear"
        >
          <PlusCircleIcon />
          <span>Criar rápido</span>
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuGroup>
          {options.map((url) => (
            <DropdownMenuItem key={url} onSelect={() => create(url)}>
              {labels[url]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
