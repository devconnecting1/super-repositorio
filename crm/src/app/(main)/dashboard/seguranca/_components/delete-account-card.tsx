"use client";

import { type FormEvent, useState, useTransition } from "react";

import { Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    "As ligações com o Google e o Asaas e o histórico de e-mails.",
    "A assinatura é encerrada e nada novo é cobrado. Mensalidade já vencida continua devida.",
    "Boletos e notas no seu Asaas e compromissos na sua Google Agenda continuam lá.",
  ];
}

export function DeleteAccountCard({ others }: { others: number }) {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  if (!account) return null;
  const owner = account.role === "owner";
  const action = owner ? "Excluir conta" : "Excluir meu acesso";

  return (
    <Card className="ring-destructive/40">
      <CardHeader>
        <CardTitle>{action}</CardTitle>
        <CardDescription>
          {owner
            ? "Apaga a sua conta e tudo o que é da empresa, para sempre."
            : "Apaga o seu acesso, para sempre. Os cadastros da empresa continuam."}
        </CardDescription>
      </CardHeader>
      <CardContent>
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
      </CardContent>
    </Card>
  );
}

function DeleteForm({ account, others, onCancel }: { account: Account; others: number; onCancel: () => void }) {
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [failure, setFailure] = useState("");
  const matches = email.trim().toLowerCase() === account.email.toLowerCase();
  const ready = matches && password.length > 0 && understood;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending) return;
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
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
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
        <Field className="gap-1.5">
          <FieldLabel htmlFor="delete-email">Digite o e-mail desta conta</FieldLabel>
          <Input
            id="delete-email"
            type="email"
            autoComplete="off"
            placeholder={account.email}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="delete-password">Sua senha</FieldLabel>
          <Input
            id="delete-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Field orientation="horizontal" className="items-start gap-2">
          <Checkbox
            id="delete-understood"
            checked={understood}
            onCheckedChange={(value) => setUnderstood(value === true)}
          />
          <FieldLabel htmlFor="delete-understood" className="font-normal">
            Entendi que tudo isso é apagado para sempre.
          </FieldLabel>
        </Field>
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
