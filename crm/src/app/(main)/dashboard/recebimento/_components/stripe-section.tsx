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
import { useSave } from "@/lib/use-save.client";
import type { Gateway } from "@/server/cobranca/page-data";
import { connectStripe, disconnectStripe } from "@/server/cobranca-actions";

import { SettingsSection } from "../../_components/settings/settings-form";

const connectSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .regex(/^rk_(live|test)_[A-Za-z0-9]{16,250}$/, 'Cole a chave restrita inteira. Ela começa com "rk_".'),
});

/** A conta da Stripe da empresa, por onde entram o boleto e o cartão. */
export function StripeSection({ gateway }: { gateway: Gateway }) {
  return (
    <SettingsSection
      title={
        <span className="flex flex-wrap items-center gap-2">
          Boleto e cartão
          {gateway.state === "on" && (
            <Badge variant={gateway.test ? "outline" : "secondary"}>
              {gateway.test ? "Ligado em teste" : "Ligado"}
            </Badge>
          )}
        </span>
      }
      description="O dinheiro cai na conta Stripe da sua empresa, e a baixa é automática."
    >
      <Content gateway={gateway} />
    </SettingsSection>
  );
}

function Content({ gateway }: { gateway: Gateway }) {
  const note = (text: string) => <p className="text-muted-foreground text-sm">{text}</p>;
  if (gateway.state === "demo") {
    return note("Com conta, a sua empresa liga a Stripe dela e o SIGRA gera o link de pagamento de cada cobrança.");
  }
  if (gateway.state === "closed") return note("O recebimento por boleto e cartão ainda não está liberado.");
  if (gateway.state === "off") {
    if (gateway.locked) return note(gateway.locked);
    return gateway.isOwner ? <ConnectForm /> : note("Quem liga é o dono da conta.");
  }
  return <Connected gateway={gateway} />;
}

function ConnectForm() {
  const { saving, run } = useSave();
  const form = useForm<z.infer<typeof connectSchema>>({
    resolver: zodResolver(connectSchema),
    defaultValues: { apiKey: "" },
  });

  function onSubmit(values: z.infer<typeof connectSchema>) {
    run(async () => {
      const result = await connectStripe(values);
      // A recusa fica embaixo do campo da chave, e não num aviso que some.
      if (!result.ok) form.setError("apiKey", { message: result.error });
      else {
        form.reset();
        if (result.warning) toast.warning(result.warning);
        else toast.success("Stripe ligada.");
      }
      return { ok: true };
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <ol className="text-muted-foreground list-decimal space-y-1 pl-5 text-sm">
        <li>Crie a conta da empresa na Stripe e complete os dados até ela liberar as cobranças.</li>
        <li>Para receber por boleto, ligue o boleto nas formas de pagamento da Stripe.</li>
        <li>
          Crie uma chave restrita com permissão de escrita em Customers, Invoices e Webhook Endpoints. As outras ficam
          sem acesso.
        </li>
        <li>Cole a chave aqui. Ela é guardada cifrada e não aparece de novo.</li>
      </ol>
      <FieldGroup className="max-w-xl gap-4">
        <Controller
          control={form.control}
          name="apiKey"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="stripe-key">Chave restrita da Stripe</FieldLabel>
              <Input {...field} id="stripe-key" type="password" autoComplete="off" aria-invalid={fieldState.invalid} />
              <FieldDescription>A Stripe cobra as taxas dela da conta da sua empresa.</FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      <Button type="submit" disabled={saving} className="self-end">
        {saving ? "Conferindo..." : "Ligar conta da Stripe"}
      </Button>
    </form>
  );
}

function Connected({ gateway }: { gateway: Extract<Gateway, { state: "on" }> }) {
  const { saving, run } = useSave();

  return (
    <div className="flex flex-col gap-4">
      <FieldGroup className="max-w-xl gap-4">
        {gateway.locked && <p className="text-muted-foreground text-sm">{gateway.locked}</p>}
        <Field className="gap-1.5">
          <FieldLabel htmlFor="stripe-account">Conta Stripe</FieldLabel>
          <Input id="stripe-account" value={gateway.accountName} readOnly />
          {!gateway.isOwner && <FieldDescription>Quem muda a ligação é o dono da conta.</FieldDescription>}
        </Field>
      </FieldGroup>
      {gateway.isOwner && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" disabled={saving} className="self-start">
              Desligar a Stripe
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Desligar a Stripe?</AlertDialogTitle>
              <AlertDialogDescription>
                O SIGRA apaga a chave e para de dar baixa sozinho. Os links já criados continuam valendo na Stripe.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Voltar</AlertDialogCancel>
              <AlertDialogAction onClick={() => run(disconnectStripe)}>Desligar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
