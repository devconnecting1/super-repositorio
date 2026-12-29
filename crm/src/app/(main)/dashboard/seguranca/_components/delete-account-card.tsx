"use client";

import { useState, useTransition } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, TriangleAlert } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type Account, useAccount } from "@/lib/account-context.client";
import { LOGIN_PATH } from "@/lib/auth-paths";
import { saveProfile } from "@/lib/profile-choice.client";
import { deleteAccount } from "@/server/account-actions";

import { SettingsPanel, SettingsSection } from "../../_components/settings/settings-form";

/** O que some e o que fica, em palavras de quem usa. */
function consequences({ role, company }: Account, others: number) {
  if (role !== "owner") {
    return [
      `O seu acesso ao SIGRA na empresa ${company}.`,
      "As pessoas que você atende passam para o dono. Os cadastros continuam na empresa.",
    ];
  }
  const team = others === 1 ? "O acesso de 1 pessoa da equipe." : `O acesso de ${others} pessoas da equipe.`;
  return [
    `A empresa ${company} com todos os cadastros, arquivos e fotos.`,
    ...(others > 0 ? [team] : []),
    "A chave PIX, a ligação com o Google e o histórico de e-mails.",
    "A assinatura é encerrada e nada novo é cobrado. Mensalidade já vencida continua devida.",
    "Os PIX já enviados continuam valendo para a chave, e os compromissos na sua Google Agenda continuam lá.",
  ];
}

export function DeleteAccountCard({ others }: { others: number }) {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  if (!account) return null;
  const owner = account.role === "owner";
  const action = owner ? "Excluir conta" : "Excluir meu acesso";

  return (
    <SettingsPanel>
      <SettingsSection
        title={<span className="text-destructive">{action}</span>}
        description={
          owner
            ? "Apaga a sua conta e tudo o que é da empresa, para sempre."
            : "Apaga o seu acesso, para sempre. Os cadastros da empresa continuam."
        }
      >
        <Field orientation="horizontal">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 aria-hidden data-icon="inline-start" />
                {action}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{action} para sempre?</DialogTitle>
                <DialogDescription>Não há como desfazer nem recuperar depois.</DialogDescription>
              </DialogHeader>
              {/* Montado só enquanto a janela está aberta: fechou, a senha digitada some. */}
              <DeleteForm account={account} others={others} onCancel={() => setOpen(false)} />
            </DialogContent>
          </Dialog>
        </Field>
      </SettingsSection>
    </SettingsPanel>
  );
}

function deleteSchema(accountEmail: string) {
  return z.object({
    email: z
      .string()
      .refine((text) => text.trim().toLowerCase() === accountEmail.toLowerCase(), "Digite o e-mail desta conta."),
    password: z.string().min(1, "Digite a sua senha."),
    understood: z.boolean().refine(Boolean, "Marque que você entendeu."),
  });
}

type DeleteValues = z.infer<ReturnType<typeof deleteSchema>>;

function DeleteForm({ account, others, onCancel }: { account: Account; others: number; onCancel: () => void }) {
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState("");
  const schema = deleteSchema(account.email);
  const form = useForm<DeleteValues>({
    resolver: zodResolver(schema),
    // O botão fica apagado até tudo conferir, então o erro aparece ao sair do campo.
    mode: "onTouched",
    defaultValues: { email: "", password: "", understood: false },
  });
  // O botão de excluir só acende com os três preenchidos como o esquema pede.
  const ready = schema.safeParse(useWatch({ control: form.control })).success;

  function onSubmit({ email, password }: DeleteValues) {
    if (pending) return;
    setFailure("");
    if (account.presentation) return void toast.info("Na apresentação nada é apagado.");
    startTransition(async () => {
      try {
        const result = await deleteAccount({ email, password, understood: true });
        if (!result.ok) return setFailure(result.error);
        // A foto fica só neste navegador: sai junto. A página recarrega do zero.
        saveProfile({ name: "", photo: "" }, account.userId);
        window.location.assign(`${LOGIN_PATH}?conta=excluida`);
      } catch {
        setFailure("Sem conexão com o servidor. Confira se a conta ainda abre antes de tentar de novo.");
      }
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Alert variant="destructive">
        <TriangleAlert aria-hidden />
        <AlertTitle>O que acontece</AlertTitle>
        <AlertDescription>
          <ul className="list-disc space-y-1 pl-4">
            {consequences(account, others).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>

      <FieldGroup className="gap-3">
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="delete-email">Digite o e-mail desta conta</FieldLabel>
              <Input
                {...field}
                id="delete-email"
                type="email"
                autoComplete="off"
                placeholder={account.email}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="delete-password">Sua senha</FieldLabel>
              <Input
                {...field}
                id="delete-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="understood"
          render={({ field, fieldState }) => (
            <Field orientation="horizontal" className="items-start gap-2" data-invalid={fieldState.invalid}>
              <Checkbox
                id="delete-understood"
                checked={field.value}
                onCheckedChange={(value) => field.onChange(value === true)}
                aria-invalid={fieldState.invalid}
              />
              <FieldLabel htmlFor="delete-understood" className="font-normal">
                Entendi que tudo isso é apagado para sempre.
              </FieldLabel>
            </Field>
          )}
        />
        {failure && <FieldError>{failure}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" variant="destructive" disabled={!ready || pending}>
          {pending ? "Excluindo..." : "Excluir permanentemente"}
        </Button>
      </DialogFooter>
    </form>
  );
}
