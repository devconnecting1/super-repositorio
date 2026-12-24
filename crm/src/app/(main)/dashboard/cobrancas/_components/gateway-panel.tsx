"use client";

import { type FormEvent, useState } from "react";

import { Landmark, RefreshCw } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSave } from "@/lib/use-save.client";
import type { Notify } from "@/server/cobranca/asaas";
import type { Gateway } from "@/server/cobranca/page-data";
import { connectAsaas, disconnectAsaas, refreshCharges, setNotify } from "@/server/cobranca-actions";

const NOTIFY: Record<Notify, string> = {
  email: "E-mail e SMS: R$ 0,99 por cobrança paga",
  whatsapp: "E-mail, SMS e WhatsApp (+ R$ 0,55)",
  nenhum: "Sem aviso automático",
};

/** Situação do recebimento por Pix e boleto, na conta Asaas da própria empresa. */
export function GatewayPanel({ gateway }: { gateway: Gateway }) {
  if (gateway.state === "demo" || gateway.state === "closed") {
    return (
      <p className="text-muted-foreground rounded-lg border p-3 text-sm">
        {gateway.state === "demo"
          ? "Com conta, a sua empresa liga o Asaas dela e o SIGRA gera o Pix e o boleto de cada cobrança."
          : "O recebimento por Pix e boleto ainda não está liberado."}
      </p>
    );
  }

  return (
    <section aria-label="Pix e boleto" className="bg-card flex flex-wrap items-center gap-3 rounded-lg border p-3">
      <Landmark aria-hidden className="text-muted-foreground size-4 shrink-0" />
      <div className="min-w-0 flex-1 basis-56">
        {gateway.state === "off" ? (
          <>
            <p className="text-sm font-medium">Receba por Pix e boleto</p>
            <p className="text-muted-foreground text-xs">
              {gateway.locked ?? "O dinheiro cai na conta Asaas da sua empresa e a baixa é automática."}
            </p>
          </>
        ) : (
          <>
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
              Pix e boleto ligados
              {gateway.test && <Badge variant="outline">Modo de teste</Badge>}
            </p>
            <p className="text-muted-foreground truncate text-xs">Conta Asaas: {gateway.accountName}</p>
            {gateway.locked && <p className="text-muted-foreground text-xs">{gateway.locked}</p>}
          </>
        )}
      </div>
      {gateway.state === "on" && <Manage gateway={gateway} />}
      {gateway.state === "off" && !gateway.locked && <Connect isOwner={gateway.isOwner} />}
    </section>
  );
}

function Manage({ gateway }: { gateway: Extract<Gateway, { state: "on" }> }) {
  const { saving, run } = useSave();

  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      {gateway.isOwner && (
        <NativeSelect
          aria-label="Aviso automático de vencimento"
          className="w-full sm:w-72"
          value={gateway.notify}
          disabled={saving}
          onChange={(event) => {
            const notify = event.target.value as Notify;
            run(
              () => setNotify(notify),
              () => toast.success("Vale para os próximos boletos."),
            );
          }}
        >
          {Object.entries(NOTIFY).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
      <Button
        variant="outline"
        size="sm"
        disabled={saving}
        onClick={() => run(refreshCharges, () => toast.success("Pagamentos conferidos."))}
      >
        <RefreshCw aria-hidden data-icon="inline-start" />
        Conferir pagamentos
      </Button>
      {gateway.isOwner && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={saving}>
              Desligar
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Desligar o Asaas?</AlertDialogTitle>
              <AlertDialogDescription>
                O SIGRA apaga a chave e para de dar baixa sozinho. Os boletos já criados continuam valendo no Asaas.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction onClick={() => run(disconnectAsaas)}>Desligar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function Connect({ isOwner }: { isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { saving, run } = useSave();
  if (!isOwner) return <p className="text-muted-foreground text-xs">Quem liga é o dono da conta.</p>;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const apiKey = String(data.get("apiKey") ?? "").trim();
    const notify = String(data.get("notify")) as Notify;
    setError(null);
    run(async () => {
      const result = await connectAsaas({ apiKey, notify });
      if (!result.ok) {
        setError(result.error);
        return { ok: true };
      }
      setOpen(false);
      if (result.warning) toast.warning(result.warning);
      else toast.success("Asaas ligado.");
      return { ok: true };
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setError(null);
      }}
    >
      <DialogTrigger asChild>
        <Button>Ligar conta do Asaas</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ligar conta do Asaas</DialogTitle>
          <DialogDescription>
            O SIGRA cria as cobranças na conta da sua empresa. O dinheiro vai direto para ela.
          </DialogDescription>
        </DialogHeader>
        <ol className="text-muted-foreground list-decimal space-y-1 pl-5 text-sm">
          <li>Crie a conta da empresa no Asaas e cadastre uma chave Pix.</li>
          <li>No Asaas, abra Integrações e gere uma chave de API.</li>
          <li>Cole a chave aqui. Ela é guardada cifrada e não aparece de novo.</li>
        </ol>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={error !== null}>
              <FieldLabel htmlFor="asaas-key">Chave de API do Asaas</FieldLabel>
              <Input
                id="asaas-key"
                name="apiKey"
                type="password"
                autoComplete="off"
                required
                aria-invalid={error !== null}
              />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="asaas-notify">Aviso de vencimento para o seu cliente</FieldLabel>
              <NativeSelect id="asaas-notify" name="notify" defaultValue="email" className="w-full">
                {Object.entries(NOTIFY).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldDescription>
                O Asaas cobra da conta da sua empresa. O WhatsApp custa R$ 0,55 por mensagem enviada.
              </FieldDescription>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Conferindo..." : "Ligar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
