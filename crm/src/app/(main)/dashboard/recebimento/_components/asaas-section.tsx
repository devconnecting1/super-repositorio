"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useSave } from "@/lib/use-save.client";
import type { Notify } from "@/server/cobranca/asaas";
import type { Gateway } from "@/server/cobranca/page-data";
import { connectAsaas, disconnectAsaas, setNotify } from "@/server/cobranca-actions";

import { SettingsSection } from "../../_components/settings/settings-form";

const NOTIFY: Record<Notify, string> = {
  email: "E-mail e SMS: R$ 0,99 por cobrança paga",
  whatsapp: "E-mail, SMS e WhatsApp (+ R$ 0,55)",
  nenhum: "Sem aviso automático",
};
const NOTIFY_HINT = "O Asaas cobra da conta da sua empresa. O WhatsApp custa R$ 0,55 por mensagem enviada.";

const notifySchema = z.enum(["nenhum", "email", "whatsapp"]);
const connectSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .regex(/^\$aact_\S{20,500}$/, 'Cole a chave inteira. Ela começa com "$aact_".'),
  notify: notifySchema,
});

/** A conta do Asaas da empresa, por onde entram o Pix e o boleto. */
export function AsaasSection({ gateway }: { gateway: Gateway }) {
  return (
    <SettingsSection
      title={
        <span className="flex flex-wrap items-center gap-2">
          Pix e boleto
          {gateway.state === "on" && (
            <Badge variant={gateway.test ? "outline" : "secondary"}>
              {gateway.test ? "Ligado em teste" : "Ligado"}
            </Badge>
          )}
        </span>
      }
      description="O dinheiro cai na conta Asaas da sua empresa, e a baixa é automática."
    >
      <Content gateway={gateway} />
    </SettingsSection>
  );
}

function Content({ gateway }: { gateway: Gateway }) {
  const note = (text: string) => <p className="text-muted-foreground text-sm">{text}</p>;
  if (gateway.state === "demo") {
    return note("Com conta, a sua empresa liga o Asaas dela e o SIGRA gera o Pix e o boleto de cada cobrança.");
  }
  if (gateway.state === "closed") return note("O recebimento por Pix e boleto ainda não está liberado.");
  if (gateway.state === "off") {
    if (gateway.locked) return note(gateway.locked);
    return gateway.isOwner ? <ConnectForm /> : note("Quem liga é o dono da conta.");
  }
  return <Connected key={gateway.notify} gateway={gateway} />;
}

function ConnectForm() {
  const { saving, run } = useSave();
  const form = useForm<z.infer<typeof connectSchema>>({
    resolver: zodResolver(connectSchema),
    defaultValues: { apiKey: "", notify: "email" },
  });

  function onSubmit(values: z.infer<typeof connectSchema>) {
    run(async () => {
      const result = await connectAsaas(values);
      // A recusa fica embaixo do campo da chave, e não num aviso que some.
      if (!result.ok) form.setError("apiKey", { message: result.error });
      else {
        form.reset();
        if (result.warning) toast.warning(result.warning);
        else toast.success("Asaas ligado.");
      }
      return { ok: true };
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <ol className="text-muted-foreground list-decimal space-y-1 pl-5 text-sm">
        <li>Crie a conta da empresa no Asaas e cadastre uma chave Pix.</li>
        <li>No Asaas, abra Integrações e gere uma chave de API.</li>
        <li>Cole a chave aqui. Ela é guardada cifrada e não aparece de novo.</li>
      </ol>
      <FieldGroup className="max-w-xl gap-4">
        <Controller
          control={form.control}
          name="apiKey"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="asaas-key">Chave de API do Asaas</FieldLabel>
              <Input {...field} id="asaas-key" type="password" autoComplete="off" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="notify"
          render={({ field }) => (
            <Field className="gap-1.5">
              <FieldLabel htmlFor="asaas-notify">Aviso de vencimento para o seu cliente</FieldLabel>
              <NativeSelect {...field} id="asaas-notify" className="w-full">
                {Object.entries(NOTIFY).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldDescription>{NOTIFY_HINT}</FieldDescription>
            </Field>
          )}
        />
      </FieldGroup>
      <Button type="submit" disabled={saving} className="self-end">
        {saving ? "Conferindo..." : "Ligar conta do Asaas"}
      </Button>
    </form>
  );
}

function Connected({ gateway }: { gateway: Extract<Gateway, { state: "on" }> }) {
  const { saving, run } = useSave();
  const form = useForm<{ notify: Notify }>({ defaultValues: { notify: gateway.notify } });

  function onSubmit({ notify }: { notify: Notify }) {
    run(
      () => setNotify(notify),
      () => toast.success("Vale para os próximos boletos."),
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FieldGroup className="max-w-xl gap-4">
        {gateway.locked && <p className="text-muted-foreground text-sm">{gateway.locked}</p>}
        <Field className="gap-1.5">
          <FieldLabel htmlFor="asaas-account">Conta Asaas</FieldLabel>
          <Input id="asaas-account" value={gateway.accountName} readOnly />
          {!gateway.isOwner && <FieldDescription>Quem muda a ligação é o dono da conta.</FieldDescription>}
        </Field>
        {gateway.isOwner && (
          <Controller
            control={form.control}
            name="notify"
            render={({ field }) => (
              <Field className="gap-1.5">
                <FieldLabel htmlFor="asaas-notify">Aviso de vencimento para o seu cliente</FieldLabel>
                <NativeSelect {...field} id="asaas-notify" className="w-full">
                  {Object.entries(NOTIFY).map(([value, label]) => (
                    <NativeSelectOption key={value} value={value}>
                      {label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <FieldDescription>{NOTIFY_HINT}</FieldDescription>
              </Field>
            )}
          />
        )}
      </FieldGroup>
      {gateway.isOwner && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="outline" disabled={saving}>
                Desligar o Asaas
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
          <Button type="submit" disabled={saving || !form.formState.isDirty}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      )}
    </form>
  );
}
