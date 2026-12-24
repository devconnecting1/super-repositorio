"use client";

import { Fragment, useSyncExternalStore } from "react";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
} from "@blocos/blocks-ui/components/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@blocos/blocks-ui/components/tabs";

import { commandText, packageManagers, type Command, type PackageManager } from "./commands";

const storageKey = "blocos:gerenciador";
const listeners = new Set<() => void>();
// Vale enquanto a página estiver aberta, mesmo que o navegador não deixe guardar.
let chosen: PackageManager | undefined;

const isManager = (value: unknown): value is PackageManager => packageManagers.includes(value as PackageManager);

function readManager(): PackageManager {
  if (chosen) return chosen;
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (isManager(saved)) return saved;
  } catch {}
  return "pnpm";
}

function chooseManager(value: unknown) {
  if (!isManager(value)) return;
  chosen = value;
  try {
    window.localStorage.setItem(storageKey, value);
  } catch {}
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** A linha quebra nos espaços; um endereço comprido quebra depois de uma barra, nunca no meio de um nome. */
function Line({ text }: { text: string }) {
  return (
    <span className="block">
      {text.split(" ").map((word, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          {word.split(/(?<=\/)(?!\/)/).map((part, position) => (
            <span key={position} className="inline-block max-w-full wrap-anywhere">
              {part}
            </span>
          ))}
        </Fragment>
      ))}
    </span>
  );
}

/** O cartão de comando do site: abas por gerenciador de pacotes e botão de copiar. A escolha vale para todos. */
export function CommandCard({ commands, label = "Comando de instalação" }: { commands: Command[]; label?: string }) {
  const manager = useSyncExternalStore(subscribe, readManager, () => "pnpm" as const);
  const text = commands.map((command) => commandText(command, manager)).join("\n");

  return (
    <CodeBlock className="rounded-none">
      <Tabs value={manager} onValueChange={chooseManager} className="gap-4 pt-1 pb-2">
        <CodeBlockHeader className="pt-0">
          <TabsList aria-label={`Gerenciador de pacotes: ${label}`} variant="line" className="gap-4 p-0">
            {packageManagers.map((option) => (
              <TabsTrigger
                key={option}
                value={option}
                className="flex-none border-0 px-0 text-muted-foreground after:bottom-0"
              >
                {option}
              </TabsTrigger>
            ))}
          </TabsList>
          <CodeBlockActions>
            <CodeBlockCopyButton key={text} value={text} aria-label={`Copiar: ${label}`} />
          </CodeBlockActions>
        </CodeBlockHeader>
        {packageManagers.map((option) => (
          <TabsContent key={option} value={option}>
            <CodeBlockContent
              wrap
              aria-label={`${label} com ${option}`}
              className="py-0 group-has-data-[slot=code-block-header]/code-block:pt-0"
            >
              {commands.map((command, index) => (
                <Line key={index} text={commandText(command, option)} />
              ))}
            </CodeBlockContent>
          </TabsContent>
        ))}
      </Tabs>
    </CodeBlock>
  );
}
