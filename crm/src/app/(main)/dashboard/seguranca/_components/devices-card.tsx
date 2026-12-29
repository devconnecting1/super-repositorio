"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { LogOut, Monitor, MonitorSmartphone, Smartphone, Tablet } from "lucide-react";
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
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { useAccount } from "@/lib/account-context.client";
import { useSave } from "@/lib/use-save.client";
import { endDevice, signOutOthers } from "@/server/account-actions";
import type { Device } from "@/server/devices";

import { SettingsSection } from "../../_components/settings/settings-form";

const UNKNOWN = "Aparelho ainda não identificado";

/** O começo do rótulo diz o tipo de aparelho ("Celular · Chrome · Android"). */
const ICONS = { Celular: Smartphone, Tablet, Computador: Monitor };

function DeviceIcon({ label }: { label: string }) {
  const Icon = ICONS[label.split(" ")[0] as keyof typeof ICONS] ?? MonitorSmartphone;
  return <Icon aria-hidden />;
}

export function DevicesCard({ devices }: { devices: Device[] | null }) {
  const account = useAccount();
  const router = useRouter();
  const { saving, run } = useSave();
  const [ending, setEnding] = useState<Device | null>(null);
  if (!account) return null;

  const others = devices?.some((device) => !device.current) ?? true;

  function leave() {
    if (account?.presentation) return void toast.info("Na apresentação nada é salvo.");
    run(signOutOthers, () => {
      toast.success("Os outros aparelhos foram desconectados.");
      router.refresh();
    });
  }

  function end() {
    const target = ending;
    if (!target) return;
    run(
      () => endDevice(target.id),
      () => {
        toast.success("Aparelho encerrado.");
        router.refresh();
      },
    );
  }

  return (
    <SettingsSection title="Aparelhos conectados" description="Onde a sua conta está aberta.">
      <div className="flex flex-col gap-3">
        {devices && devices.length > 0 && (
          <ItemGroup className="gap-2">
            {devices.map((device) => (
              <Item key={device.id} variant="outline" role="listitem">
                <ItemMedia variant="icon">
                  <DeviceIcon label={device.label} />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle className="flex-wrap">
                    {device.label || UNKNOWN}
                    {device.current && <Badge variant="secondary">Este aparelho</Badge>}
                  </ItemTitle>
                  <ItemDescription className="line-clamp-none">
                    Último acesso: {device.lastSeen}
                    <br />
                    Entrou em {device.since}
                    {/* O IP fica na própria linha: um IPv6 é comprido e precisa poder quebrar. */}
                    {device.ip && <span className="block break-all">IP {device.ip}</span>}
                  </ItemDescription>
                </ItemContent>
                {!device.current && (
                  <ItemActions>
                    <Button variant="outline" size="sm" disabled={saving} onClick={() => setEnding(device)}>
                      Encerrar
                    </Button>
                  </ItemActions>
                )}
              </Item>
            ))}
          </ItemGroup>
        )}
        <p className="text-muted-foreground text-sm">
          Não reconhece algum? Encerre e troque a senha. O acesso encerrado cai em até 1 hora.
        </p>
        {others && (
          <Button variant="outline" className="self-start" disabled={saving} onClick={leave}>
            <LogOut aria-hidden data-icon="inline-start" />
            {saving ? "Saindo..." : "Sair dos outros aparelhos"}
          </Button>
        )}
      </div>

      <AlertDialog open={ending !== null} onOpenChange={(open) => !open && setEnding(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Encerrar este acesso?</AlertDialogTitle>
            <AlertDialogDescription>
              {ending && (ending.label || UNKNOWN)}, último acesso em {ending?.lastSeen}. Para voltar, será preciso
              entrar de novo com a senha.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={end}>
              Encerrar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsSection>
  );
}
