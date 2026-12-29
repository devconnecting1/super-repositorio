"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PixCode } from "@/components/pix-code";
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
import { TRIAL_DAYS } from "@/lib/billing";
import { normalizeKey, PIX_CITY_MAX, PIX_HOLDER_MAX, PIX_KEY_KINDS, type PixKeyKind, pixCode } from "@/lib/pix";
import { useSave } from "@/lib/use-save.client";
import type { Receiving, SavedPixKey } from "@/server/cobranca/page-data";
import { removePixKey, savePixKey } from "@/server/pix-actions";

import { SettingsSection } from "../../_components/settings/settings-form";

/** A chave PIX da empresa, que monta o QR das cobranças. */
export function PixSection({ receiving }: { receiving: Receiving }) {
  return (
    <SettingsSection
      title={
        <span className="flex flex-wrap items-center gap-2">
          PIX nas cobranças
          {receiving.state === "ready" && receiving.account && <Badge variant="secondary">Cadastrada</Badge>}
        </span>
      }
      description="O dinheiro cai direto na conta da sua empresa, sem intermediário."
    >
      <Content receiving={receiving} />
    </SettingsSection>
  );
}

const note = (text: string) => <p className="text-muted-foreground text-sm">{text}</p>;

function Content({ receiving }: { receiving: Receiving }) {
  if (receiving.state === "demo") {
    return note("Com conta, a sua empresa cadastra a chave PIX e o SIGRA monta o QR de cada cobrança.");
  }
  if (receiving.state === "closed") return note("O PIX nas cobranças ainda não está liberado.");

  const { account, developer, isOwner, locked } = receiving;
  if (locked && !account) return note(locked);
  if (!isOwner) {
    return note(
      account
        ? `Chave cadastrada em nome de ${account.holder}. Quem muda é o dono da conta.`
        : "Quem cadastra a chave é o dono da conta.",
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {locked && note(locked)}
      {developer &&
        note(
          account
            ? "Esta chave também recebe as mensalidades do SIGRA."
            : `Esta chave recebe as mensalidades do SIGRA. Ao salvar, a assinatura abre: contas novas passam a ter ${TRIAL_DAYS} dias de teste grátis.`,
        )}
      <KeyForm key={account?.updatedAt ?? "nova"} account={account} developer={developer} />
      {account && <SavedKey account={account} developer={developer} />}
    </div>
  );
}

const formSchema = z
  .object({
    kind: z.enum(PIX_KEY_KINDS.map((item) => item.id) as [PixKeyKind, ...PixKeyKind[]]),
    key: z.string().trim().min(1, "Digite a chave."),
    holder: z.string().trim().min(1, "Digite o nome."),
    city: z.string().trim().min(1, "Digite a cidade."),
  })
  .refine((values) => !values.key || normalizeKey(values.kind, values.key) !== null, {
    path: ["key"],
    message: "A chave não confere com o tipo escolhido.",
  });

type Values = z.infer<typeof formSchema>;

function KeyForm({ account, developer }: { account: SavedPixKey | null; developer: boolean }) {
  const { saving, run } = useSave();
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      kind: account?.kind ?? "aleatoria",
      key: account?.key ?? "",
      holder: account?.holder ?? "",
      city: account?.city ?? "",
    },
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const example = PIX_KEY_KINDS.find((item) => item.id === kind)?.example;

  function onSubmit(values: Values) {
    run(
      () => savePixKey(values),
      () => toast.success(developer ? "Chave salva. A assinatura está aberta." : "Chave salva."),
    );
  }

  const text = (name: "holder" | "city", label: string, max: number, hint: string) => (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <Field className="gap-1.5" data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`pix-${name}`}>{label}</FieldLabel>
          <Input {...field} id={`pix-${name}`} maxLength={max} autoComplete="off" aria-invalid={fieldState.invalid} />
          <FieldDescription>{hint}</FieldDescription>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FieldGroup className="max-w-xl gap-4">
        <Controller
          control={form.control}
          name="kind"
          render={({ field }) => (
            <Field className="gap-1.5">
              <FieldLabel htmlFor="pix-kind">Tipo de chave</FieldLabel>
              <NativeSelect id="pix-kind" {...field}>
                {PIX_KEY_KINDS.map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <FieldDescription>
                Prefira uma chave aleatória, criada no app do seu banco: o copia e cola leva a chave dentro, e quem
                recebe o código não vê o seu CPF, CNPJ, e-mail ou celular.
              </FieldDescription>
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="key"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="pix-key">Chave PIX</FieldLabel>
              <Input
                {...field}
                id="pix-key"
                placeholder={example}
                maxLength={120}
                autoComplete="off"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {text("holder", "Nome de quem recebe", PIX_HOLDER_MAX, "O banco de quem paga mostra o nome da conta.")}
        {text("city", "Cidade", PIX_CITY_MAX, "A cidade da sua empresa.")}
        <p className="text-muted-foreground text-sm">
          Para pessoa física, alguns bancos cobram tarifa depois de 30 PIX de venda recebidos no mês.
        </p>
      </FieldGroup>
      <Button type="submit" disabled={saving} className="self-end">
        {saving ? "Salvando..." : "Salvar chave"}
      </Button>
    </form>
  );
}

/** Um QR sem valor para conferir no banco, e o botão de apagar. */
function SavedKey({ account, developer }: { account: SavedPixKey; developer: boolean }) {
  const { saving, run } = useSave();

  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <div>
        <p className="text-sm font-medium">Confira a sua chave</p>
        <p className="text-muted-foreground text-sm">
          Leia este QR no app do seu banco e veja o nome que aparece. Não precisa pagar. Salva em{" "}
          {format(parseISO(account.updatedAt), "dd/MM/yyyy")}.
        </p>
      </div>
      <PixCode code={pixCode(account)} label="QR para conferir a chave PIX" />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" disabled={saving} className="self-start">
            Apagar a chave
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar a chave PIX?</AlertDialogTitle>
            <AlertDialogDescription>
              O SIGRA para de montar o QR nas cobranças
              {developer ? " e a assinatura fica fechada" : ""}. Os códigos já enviados continuam pagando para essa
              chave.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={() => run(removePixKey)}>Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
