"use client";

import { useState } from "react";

import { Unplug } from "lucide-react";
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
  presetPermissions,
  readOnlyPermissions,
} from "@/lib/ai";
import { formatWhen } from "@/lib/brazil-date";
import { useSave } from "@/lib/use-save.client";
import type { AiConnectionView, AiLogView, AiPageData } from "@/server/ai/page-data";
import { disconnectAi, saveAiSettings } from "@/server/ai-actions";

import { SettingsActions, SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";
import { ConnectApp } from "./connect-app";

/** Preenche a tabela de uma vez; só vale depois de salvar. */
const PRESETS: { name: string; ops: readonly AiOp[] }[] = [
  { name: "Só ver", ops: ["ver"] },
  { name: "Criar e alterar (recomendado)", ops: ["ver", "criar", "alterar"] },
  { name: "Tudo, com excluir", ops: AI_OPS },
  { name: "Desmarcar tudo", ops: [] },
];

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
      <ConnectApp
        account={account}
        address={address}
        enabled={data.enabled}
        permissions={data.permissions}
        modules={modules}
      />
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
  // O que está gravado, para dizer se o que está marcado já vale.
  const [stored, setStored] = useState(() => JSON.stringify(cleanPermissions(data.permissions)));
  const locked = !isOwner || saving;
  const changed = JSON.stringify(cleanPermissions(chosen)) !== stored;
  const nothing = !Object.values(chosen).some((row) => row?.ver);

  function save(next: { enabled: boolean; permissions: AiPermissions }, done: string, undo?: () => void) {
    if (presentation) return void toast.info("Na apresentação nada é salvo.");
    run(
      async () => {
        const result = await saveAiSettings(next);
        if (!result.ok) undo?.();
        return result;
      },
      () => {
        setStored(JSON.stringify(cleanPermissions(next.permissions)));
        toast.success(done);
      },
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
        description="Você usa a IA da sua própria conta, como o Claude ou o ChatGPT. O SIGRA não cobra a mais por isso."
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <Label htmlFor="ai-enabled">Permitir apps de IA nesta empresa</Label>
            <Switch id="ai-enabled" checked={enabled} disabled={locked} onCheckedChange={switchAi} />
          </div>
          <p className="text-muted-foreground text-sm">
            O que a IA ler é enviado à empresa do app (Anthropic, no Claude; OpenAI, no ChatGPT; Google, no Gemini) e
            segue as regras dela.
          </p>
          {!isOwner && <p className="text-muted-foreground text-sm">Só o dono da conta muda o que a IA pode fazer.</p>}
        </div>
      </SettingsSection>

      <SettingsSection
        title="O que a IA pode fazer"
        description="Vale para todos os apps conectados. A IA nunca faz mais do que a pessoa que a conectou já faz."
      >
        <div className="flex flex-col gap-3">
          {modules.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border p-3 text-sm">
              Esta conta não tem nenhum módulo para liberar à IA. Confira em Configurações, Módulos.
            </p>
          ) : (
            <>
              {isOwner && (
                <div className="flex flex-col gap-2">
                  <p className="text-muted-foreground text-sm">
                    Comece por um atalho e ajuste linha por linha. Quem cria, altera ou exclui também precisa ver.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((preset) => (
                      <Button
                        key={preset.name}
                        variant="outline"
                        size="sm"
                        disabled={locked || !enabled}
                        onClick={() => setChosen(presetPermissions(modules, preset.ops))}
                      >
                        {preset.name}
                      </Button>
                    ))}
                  </div>
                  {!enabled && <p className="text-sm">Ligue “Permitir apps de IA” acima para escolher.</p>}
                </div>
              )}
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
              <p className="text-muted-foreground text-sm" aria-live="polite">
                {nothing && "Nada marcado: a IA não vê nem muda nada. "}
                {changed ? "Você ainda não salvou o que marcou." : "O que está marcado já vale."} Excluir não dá para
                desfazer.
              </p>
            </>
          )}
          {isOwner && (
            <SettingsActions>
              <Button
                disabled={locked || !enabled || modules.length === 0}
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
