"use client";

import { useState } from "react";

import { Copy, Unplug } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAccount } from "@/lib/account-context.client";
import {
  AI_OP_NAMES,
  AI_OPS,
  type AiModuleKey,
  type AiOp,
  type AiPermissions,
  type CompanyModule,
  cleanPermissions,
  companyModules,
  readOnlyPermissions,
} from "@/lib/ai";
import { formatWhen } from "@/lib/brazil-date";
import { useSave } from "@/lib/use-save.client";
import type { AiConnectionView, AiLogView, AiPageData } from "@/server/ai/page-data";
import { disconnectAi, saveAiSettings } from "@/server/ai-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

const DID: Record<AiLogView["op"], string> = { criar: "Criou", alterar: "Alterou", excluir: "Excluiu" };

export function AiSettings({ data, address }: { data: AiPageData; address: string }) {
  const account = useAccount();
  if (!account) return null;
  if (!data.available && !account.presentation) {
    return <p className="text-muted-foreground py-5 text-sm">Os assistentes de IA ainda não estão disponíveis aqui.</p>;
  }
  const modules = companyModules(account.segment, account.teamSize, account.hiddenModules);
  const isOwner = account.role === "owner";

  return (
    <SettingsPanel>
      <Permissions data={data} modules={modules} isOwner={isOwner} presentation={account.presentation === true} />
      <HowToConnect address={address} enabled={data.enabled} />
      <Connections connections={data.connections} isOwner={isOwner} />
      <History log={data.log} isOwner={isOwner} />
    </SettingsPanel>
  );
}

function Permissions({
  data,
  modules,
  isOwner,
  presentation,
}: {
  data: AiPageData;
  modules: CompanyModule[];
  isOwner: boolean;
  presentation: boolean;
}) {
  const { saving, run } = useSave();
  const [enabled, setEnabled] = useState(data.enabled);
  const [chosen, setChosen] = useState<AiPermissions>(() =>
    Object.keys(data.permissions).length > 0 ? cleanPermissions(data.permissions) : readOnlyPermissions(modules),
  );
  const locked = !isOwner || saving;

  function save(next: { enabled: boolean; permissions: AiPermissions }, done: string, undo?: () => void) {
    if (presentation) return void toast.info("Na apresentação nada é salvo.");
    run(
      async () => {
        const result = await saveAiSettings(next);
        if (!result.ok) undo?.();
        return result;
      },
      () => toast.success(done),
    );
  }

  function switchAi(next: boolean) {
    setEnabled(next);
    save({ enabled: next, permissions: chosen }, next ? "IA ligada." : "IA desligada.", () => setEnabled(!next));
  }

  function toggle(key: AiModuleKey, op: AiOp, value: boolean) {
    setChosen((current) => {
      const row = { ...current[key], [op]: value };
      // Sem ver, não há o que criar, mudar nem apagar.
      const next = op === "ver" && !value ? {} : row;
      return cleanPermissions({ ...current, [key]: next });
    });
  }

  return (
    <>
      <SettingsSection
        title="Usar IA no SIGRA"
        description="Você usa o Claude ou o ChatGPT da sua própria conta. O SIGRA não cobra a mais por isso."
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <Label htmlFor="ai-enabled">Permitir apps de IA nesta empresa</Label>
            <Switch id="ai-enabled" checked={enabled} disabled={locked} onCheckedChange={switchAi} />
          </div>
          <p className="text-muted-foreground text-sm">
            O que a IA ler é enviado à empresa do app (Anthropic, no Claude; OpenAI, no ChatGPT) e segue as regras dela.
          </p>
          {!isOwner && <p className="text-muted-foreground text-sm">Só o dono da conta muda o que a IA pode fazer.</p>}
        </div>
      </SettingsSection>

      <SettingsSection
        title="O que a IA pode fazer"
        description="Vale para todos os apps conectados. A IA nunca faz mais do que a pessoa que a conectou já faz."
      >
        <div className="flex flex-col gap-3">
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-medium">
                    Módulo
                  </th>
                  {AI_OPS.map((op) => (
                    <th key={op} scope="col" className="w-13 px-0 py-2 text-center text-xs font-medium sm:w-16">
                      {AI_OP_NAMES[op]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {modules.map((module) => (
                  <tr key={module.key}>
                    <th scope="row" className="px-3 py-2 text-left font-normal">
                      <span className="block font-medium break-words">{module.label}</span>
                      <span className="text-muted-foreground block text-xs">Alterar: {module.change}</span>
                    </th>
                    {AI_OPS.map((op) => (
                      <td key={op} className="px-0 py-2 text-center">
                        {module.ops.includes(op) ? (
                          <Checkbox
                            className="mx-auto"
                            aria-label={`${AI_OP_NAMES[op]} ${module.label}`}
                            checked={chosen[module.key]?.[op] === true}
                            disabled={locked || !enabled}
                            onCheckedChange={(value) => toggle(module.key, op, value === true)}
                          />
                        ) : (
                          <span className="text-muted-foreground" title="A tela também não faz isso">
                            <span aria-hidden>–</span>
                            <span className="sr-only">Não existe</span>
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {isOwner && (
            <SettingsActions>
              <Button
                variant="outline"
                disabled={locked || !enabled}
                onClick={() => setChosen(readOnlyPermissions(modules))}
              >
                Só ver
              </Button>
              <Button
                disabled={locked || !enabled}
                onClick={() => save({ enabled, permissions: chosen }, "Permissões salvas.")}
              >
                {saving ? "Salvando..." : "Salvar permissões"}
              </Button>
            </SettingsActions>
          )}
        </div>
      </SettingsSection>
    </>
  );
}

function HowToConnect({ address, enabled }: { address: string; enabled: boolean }) {
  function copy() {
    navigator.clipboard.writeText(address).then(
      () => toast.success("Endereço copiado."),
      () => toast.error("Não consegui copiar. Selecione e copie."),
    );
  }

  return (
    <SettingsSection title="Como conectar" description="Cada pessoa conecta o app de IA dela, com o próprio login.">
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Input readOnly value={address} aria-label="Endereço para o app de IA" onFocus={(e) => e.target.select()} />
          <Button variant="outline" onClick={copy}>
            <Copy aria-hidden data-icon="inline-start" />
            Copiar
          </Button>
        </div>
        {!enabled && <p className="text-muted-foreground text-sm">Ligue a IA acima antes de conectar.</p>}
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-medium">Claude</p>
          <ol className="text-muted-foreground list-decimal pl-5">
            <li className="break-words">Abra claude.ai/customize/connectors.</li>
            <li>Toque em “+ Add”, depois em “Add custom connector”, e cole o endereço.</li>
            <li>Continue com o login OAuth, adicione, entre no SIGRA e permita.</li>
          </ol>
          <p className="text-muted-foreground">
            Vale em todos os planos; o grátis aceita um conector. Em plano de equipe, o dono da organização adiciona
            primeiro e cada pessoa só toca em Connect.
          </p>
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <p className="font-medium">ChatGPT, pelo navegador</p>
          <ol className="text-muted-foreground list-decimal pl-5">
            <li>Abra chatgpt.com/plugins.</li>
            <li>Toque no botão de mais e em “Add custom MCP server”.</li>
            <li>Dê um nome, cole o endereço em “Server URL” e escolha OAuth.</li>
            <li>Aceite o aviso, crie, entre no SIGRA e permita.</li>
          </ol>
          <p className="text-muted-foreground">
            No ChatGPT, criar e alterar depende do plano: Business, Enterprise e Edu liberam; no Plus e no Pro pode
            ficar só para consulta.
          </p>
        </div>
      </div>
    </SettingsSection>
  );
}

function Connections({ connections, isOwner }: { connections: AiConnectionView[]; isOwner: boolean }) {
  const { saving, run } = useSave();
  const [leaving, setLeaving] = useState<AiConnectionView | null>(null);

  return (
    <SettingsSection
      title="Apps conectados"
      description={isOwner ? "Os apps de toda a equipe. Desconectar vale na hora." : "Os seus apps conectados."}
    >
      {connections.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nenhum app conectado.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {connections.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <span className="break-words">{item.app}</span>
                  {item.host && <Badge variant="secondary">{item.host}</Badge>}
                </p>
                <p className="text-muted-foreground text-xs">
                  {item.own ? "Você" : item.person} · desde {formatWhen(item.since)}
                  {item.lastUsed ? ` · último uso ${formatWhen(item.lastUsed)}` : " · ainda não usado"}
                </p>
              </div>
              <Button variant="ghost" size="sm" disabled={saving} onClick={() => setLeaving(item)}>
                <Unplug aria-hidden data-icon="inline-start" />
                Desconectar
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog open={leaving !== null} onOpenChange={(open) => !open && setLeaving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desconectar {leaving?.app}?</AlertDialogTitle>
            <AlertDialogDescription>
              O app para de ver e de mudar os dados na hora. Para voltar, é preciso adicionar o SIGRA nele de novo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const id = leaving?.id;
                if (id)
                  run(
                    () => disconnectAi(id),
                    () => toast.success("App desconectado."),
                  );
              }}
            >
              Desconectar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsSection>
  );
}

function History({ log, isOwner }: { log: AiLogView[]; isOwner: boolean }) {
  return (
    <SettingsSection
      title="O que a IA fez"
      description={
        isOwner ? "As últimas 50 mudanças feitas por apps de IA." : "As últimas mudanças feitas pelos seus apps."
      }
    >
      {log.length === 0 ? (
        <p className="text-muted-foreground text-sm">A IA ainda não mudou nada.</p>
      ) : (
        <ul className="max-h-80 divide-y overflow-y-auto rounded-lg border">
          {log.map((entry) => (
            <li key={entry.id} className="p-3">
              <p className="text-sm break-words">
                {DID[entry.op]} em {entry.module}
                {entry.item && `: ${entry.item}`}
              </p>
              <p className="text-muted-foreground text-xs">
                {formatWhen(entry.when)} · {entry.person} · {entry.app}
              </p>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
