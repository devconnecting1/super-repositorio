import {
  CalendarIcon,
  CheckIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  TrashIcon,
  TriangleAlertIcon,
  UsersIcon,
  WalletIcon,
  XIcon,
  SettingsIcon,
} from "lucide-react";

import { CodeBlock } from "@/features/installation/code-block";

import { Lista, Texto, Titulo } from "../prose";

const icones = [
  [PlusIcon, "PlusIcon", "Criar"],
  [PencilIcon, "PencilIcon", "Editar"],
  [TrashIcon, "TrashIcon", "Excluir"],
  [SearchIcon, "SearchIcon", "Buscar"],
  [SendIcon, "SendIcon", "Enviar"],
  [CheckIcon, "CheckIcon", "Confirmar"],
  [XIcon, "XIcon", "Fechar"],
  [TriangleAlertIcon, "TriangleAlertIcon", "Atenção"],
  [UsersIcon, "UsersIcon", "Clientes"],
  [CalendarIcon, "CalendarIcon", "Agenda"],
  [WalletIcon, "WalletIcon", "Cobranças"],
  [SettingsIcon, "SettingsIcon", "Configurações"],
] as const;

export default function Guia() {
  return (
    <>
      <Texto>Os componentes usam os ícones da biblioteca lucide-react. Estes resolvem a maioria das telas:</Texto>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {icones.map(([Icone, nome, uso]) => (
          <li key={nome} className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3 text-center">
            <Icone aria-hidden="true" className="size-5" />
            <span className="text-sm">{uso}</span>
            <code className="font-mono text-xs break-all text-muted-foreground">{nome}</code>
          </li>
        ))}
      </ul>
      <Titulo>Como usar</Titulo>
      <CodeBlock
        code={`// Ao lado de texto: o ícone é enfeite.\n<Button>\n  <PlusIcon data-icon="inline-start" /> Novo cliente\n</Button>\n\n// Sozinho: o botão precisa de nome.\n<Button size="icon" aria-label="Excluir cliente">\n  <TrashIcon />\n</Button>`}
        language="tsx"
      />
      <Lista
        itens={[
          "O mesmo ícone sempre para a mesma ação.",
          "Na dúvida, texto. Ícone sem legenda só quando todo mundo entende.",
          "Tamanho padrão de 16 px (size-4) junto do texto.",
        ]}
      />
    </>
  );
}
