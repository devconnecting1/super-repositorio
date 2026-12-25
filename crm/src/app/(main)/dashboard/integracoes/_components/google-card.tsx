"use client";

import { CalendarClock, Check, Mail } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GOOGLE_CONNECT_PATH, GOOGLE_SERVICES, type GoogleService } from "@/lib/google";
import { useSave } from "@/lib/use-save.client";
import { disconnectGoogle } from "@/server/google-actions";

import { SettingsSection } from "../../_components/settings/settings-form";

const ICONS = { agenda: CalendarClock, gmail: Mail };

const ON_DISCONNECT: Record<GoogleService, string> = {
  agenda: "Os compromissos já enviados continuam na sua Google Agenda, e os novos deixam de ir.",
  gmail: "O SIGRA deixa de enviar pelo seu Gmail. O registro do que já saiu continua aqui.",
};

export function GoogleCard({
  service,
  available,
  presentation,
  connection,
}: {
  service: GoogleService;
  /** Falso enquanto as chaves do Google não estão no servidor. */
  available: boolean;
  presentation: boolean;
  connection?: { email: string; since: string; broken: boolean };
}) {
  const { name, description, access } = GOOGLE_SERVICES[service];
  const { saving, run } = useSave();
  const Icon = ICONS[service];
  const active = connection && !connection.broken;
  const connect = `${GOOGLE_CONNECT_PATH}?servico=${service}`;

  return (
    <SettingsSection
      title={
        <span className="flex flex-wrap items-center gap-2">
          <Icon aria-hidden className="size-4" />
          {name}
          {connection && (
            <Badge variant={active ? "secondary" : "destructive"}>{active ? "Conectado" : "Precisa reconectar"}</Badge>
          )}
        </span>
      }
      description={description}
    >
      <div className="flex flex-col gap-4 text-sm">
        {connection && (
          <p className="break-words">
            Conta <span className="font-medium">{connection.email}</span>, desde {connection.since}.
            {connection.broken && " O Google não aceita mais este acesso."}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <p className="font-medium">{connection ? "Acessos permitidos" : "Acessos que o SIGRA vai pedir"}</p>
          <ul className="text-muted-foreground flex flex-col gap-2">
            {access.map((item) => (
              <li key={item} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        {!available && !presentation && <p>A conexão ainda não está disponível neste SIGRA.</p>}
        {presentation && <p>Na apresentação nada é conectado.</p>}
        <div className="flex flex-wrap gap-2">
          {!active &&
            (available && !presentation ? (
              // Endereço do servidor que leva ao Google: precisa de navegação completa.
              <Button asChild>
                <a href={connect}>{connection ? "Reconectar" : `Conectar ${name}`}</a>
              </Button>
            ) : (
              <Button disabled>Conectar {name}</Button>
            ))}
          {connection && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={saving}>
                  {saving ? "Desconectando..." : "Desconectar"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Desconectar {name}?</AlertDialogTitle>
                  <AlertDialogDescription>{ON_DISCONNECT[service]}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Voltar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => run(() => disconnectGoogle(service))}>
                    Desconectar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
    </SettingsSection>
  );
}
