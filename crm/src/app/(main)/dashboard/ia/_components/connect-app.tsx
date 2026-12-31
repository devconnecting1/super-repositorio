"use client";

import { type ReactNode, useState } from "react";

import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Account } from "@/lib/account-context.client";
import { AI_OP_NAMES, type AiPermissions, allowedOps, type CompanyModule, readOnlyPermissions } from "@/lib/ai";
import {
  type AiScope,
  claudeCodeCommand,
  claudeInstallLink,
  connectPrompt,
  geminiCommand,
  narrowPermissions,
  scopePath,
} from "@/lib/ai-connect";
import { companySegment } from "@/lib/pipeline";

import { SettingsSection } from "../../_components/settings/settings-form";

type App = "claude" | "chatgpt" | "gemini" | "code";

const APPS: { id: App; name: string; docs: string }[] = [
  { id: "claude", name: "Claude", docs: "https://claude.com/docs/connectors/custom/add-unlisted" },
  { id: "chatgpt", name: "ChatGPT", docs: "https://developers.openai.com/plugins/deploy/connect-chatgpt" },
  { id: "gemini", name: "Gemini", docs: "https://support.google.com/gemini/answer/17209137" },
  { id: "code", name: "Claude Code", docs: "https://code.claude.com/docs/en/mcp-quickstart" },
];

function copy(text: string, done: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success(done),
    () => toast.error("Não consegui copiar. Selecione e copie."),
  );
}

/** Um valor para copiar: o endereço ou o comando. */
function CopyLine({ value, label, done }: { value: string; label: string; done: string }) {
  return (
    <div className="flex gap-2">
      <Input readOnly value={value} aria-label={label} onFocus={(event) => event.target.select()} />
      <Button variant="outline" onClick={() => copy(value, done)}>
        <Copy aria-hidden data-icon="inline-start" />
        Copiar
      </Button>
    </div>
  );
}

function OpenLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild className="w-fit">
      <a href={href} target="_blank" rel="noreferrer">
        {children}
        <ExternalLink aria-hidden data-icon="inline-end" />
      </a>
    </Button>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className="bg-muted flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="text-sm font-medium">{title}</p>
        {children}
      </div>
    </li>
  );
}

const hint = "text-muted-foreground text-sm";

export function ConnectApp({
  account,
  address,
  enabled,
  permissions,
  modules,
}: {
  account: Account;
  address: string;
  enabled: boolean;
  permissions: AiPermissions;
  modules: CompanyModule[];
}) {
  const [app, setApp] = useState<App>("claude");
  const [readOnly, setReadOnly] = useState(false);
  const [left, setLeft] = useState<string[]>([]);

  // Antes de ligar a IA nada foi salvo: vale o ponto de partida, que é só ver.
  const saved = Object.keys(permissions).length > 0 ? permissions : readOnlyPermissions(modules);
  const available = modules.filter((module) => allowedOps(saved, module).size > 0);
  const kept = available.filter((module) => !left.includes(module.key));
  const chosen = kept.length > 0 ? kept : available;
  const scope: AiScope = {
    readOnly,
    parts: chosen.length < available.length ? chosen.map((module) => module.key) : null,
  };
  const url = `${address}${scopePath(scope)}`;
  const current = APPS.find((item) => item.id === app) ?? APPS[0];

  const segment = companySegment(account.segment, { stages: account.stages, origins: account.origins });
  const narrowed = narrowPermissions(saved, scope);
  const prompt = connectPrompt({
    company: account.company,
    segment: segment.name,
    person: account.name || account.email,
    stages: chosen.some((module) => module.key === "clientes") ? segment.stages : [],
    origins: chosen.some((module) => module.key === "clientes") ? segment.channels.map(({ name }) => name) : [],
    modules: chosen.map((module) => ({
      key: module.key,
      label: module.label,
      ops: [...allowedOps(narrowed, module)].map((op) => AI_OP_NAMES[op].toLowerCase()),
    })),
    readOnly,
    app,
    address: url,
  });

  return (
    <SettingsSection
      title="Conectar um app de IA"
      description="Escolha o app e o que ele recebe, adicione o SIGRA e mande o prompt pronto. Cada pessoa usa o próprio login."
    >
      <div className="flex flex-col gap-5">
        {!enabled && <p className={hint}>Ligue a IA acima antes de conectar.</p>}

        <div className="flex flex-col gap-2">
          <p id="ai-app" className="text-sm font-medium">
            Qual IA você usa?
          </p>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby="ai-app"
            className="flex-wrap"
            value={app}
            onValueChange={(value) => value && setApp(value as App)}
          >
            {APPS.map((item) => (
              <ToggleGroupItem key={item.id} value={item.id}>
                {item.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className={hint}>O modelo de IA você escolhe dentro do próprio app.</p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
          <div>
            <Label htmlFor="ai-read-only">Só leitura</Label>
            <p className={hint}>A IA consulta e não muda nada. Bom para começar.</p>
          </div>
          <Switch id="ai-read-only" checked={readOnly} onCheckedChange={setReadOnly} />
        </div>

        {available.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p id="ai-parts" className="text-sm font-medium">
              Partes do SIGRA
            </p>
            <ToggleGroup
              type="multiple"
              variant="outline"
              size="sm"
              aria-labelledby="ai-parts"
              className="flex-wrap"
              value={chosen.map((module) => module.key)}
              onValueChange={(value) => {
                // Sem nenhuma parte não há o que conectar: a última fica marcada.
                if (value.length > 0) {
                  setLeft(available.filter((module) => !value.includes(module.key)).map((module) => module.key));
                }
              }}
            >
              {available.map((module) => (
                <ToggleGroupItem key={module.key} value={module.key} className="data-[state=off]:opacity-50">
                  {module.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className={hint}>Deixe só o que vai usar: a IA acerta mais com menos ferramentas.</p>
          </div>
        ) : (
          <p className={hint}>Nenhum módulo está liberado em “O que a IA pode fazer”.</p>
        )}

        <ol className="flex flex-col gap-5">
          <Step number={1} title={`Adicione o SIGRA no ${current.name}`}>
            <CopyLine value={url} label="Endereço do SIGRA para o app de IA" done="Endereço copiado." />

            {app === "claude" && (
              <>
                <OpenLink href={claudeInstallLink(url)}>Adicionar ao Claude</OpenLink>
                <p className={hint}>
                  Abre o Claude já preenchido: confira, adicione, continue com o login (OAuth), entre no SIGRA e
                  permita. Se ele perguntar qual cliente OAuth usar, escolha “Register automatically”.
                </p>
                <p className={hint}>
                  Vale em todos os planos; o grátis aceita um conector. Em plano de equipe, o dono da organização
                  adiciona primeiro,{" "}
                  <a className="underline" href={claudeInstallLink(url, true)} target="_blank" rel="noreferrer">
                    por este link
                  </a>
                  , e cada pessoa só toca em Connect.
                </p>
              </>
            )}

            {app === "chatgpt" && (
              <>
                <OpenLink href="https://chatgpt.com/plugins">Abrir o ChatGPT</OpenLink>
                <ol className="text-muted-foreground list-decimal pl-5 text-sm">
                  <li>Toque no botão de mais e em “Add custom MCP server”.</li>
                  <li>Dê um nome, cole o endereço em “Server URL” e escolha OAuth.</li>
                  <li>Aceite o aviso, crie, entre no SIGRA e permita.</li>
                </ol>
                <p className={hint}>
                  O ChatGPT não tem link que preenche sozinho. Criar e alterar depende do plano: Business, Enterprise e
                  Edu liberam; no Plus e no Pro pode ficar só para consulta.
                </p>
              </>
            )}

            {app === "gemini" && (
              <>
                <p className={hint}>
                  No app do Gemini ainda não dá no Brasil: o Google só libera apps próprios para maiores de 18 anos nos
                  Estados Unidos, com conta pessoal e em inglês. Por aqui, use o Claude ou o ChatGPT.
                </p>
                <p className={hint}>
                  Quem programa e tem o Gemini CLI (planos pagos) conecta pelo terminal. Depois, dentro dele, digite
                  /mcp auth sigra.
                </p>
                <CopyLine value={geminiCommand(url)} label="Comando para o Gemini CLI" done="Comando copiado." />
              </>
            )}

            {app === "code" && (
              <>
                <p className={hint}>Rode no terminal:</p>
                <CopyLine value={claudeCodeCommand(url)} label="Comando para o Claude Code" done="Comando copiado." />
                <p className={hint}>
                  Depois, dentro do Claude Code, digite /mcp, escolha sigra, faça o login e permita.
                </p>
              </>
            )}

            <a className="w-fit text-sm underline" href={current.docs} target="_blank" rel="noreferrer">
              Passo a passo oficial do {current.name}
            </a>
          </Step>

          <Step number={2} title="Mande o prompt pronto">
            <p className={hint}>
              Cole numa conversa nova. Ele leva os dados da sua conta e o que está liberado, sem senha nenhuma. Se o
              SIGRA ainda não estiver ligado, {app === "code" ? "o próprio Claude Code instala" : "a IA guia você"}.
            </p>
            <Textarea readOnly value={prompt} aria-label="Prompt pronto" className="max-h-64 text-sm md:text-sm" />
            <Button variant="outline" className="w-fit" onClick={() => copy(prompt, "Prompt copiado.")}>
              <Copy aria-hidden data-icon="inline-start" />
              Copiar prompt
            </Button>
          </Step>
        </ol>
      </div>
    </SettingsSection>
  );
}
