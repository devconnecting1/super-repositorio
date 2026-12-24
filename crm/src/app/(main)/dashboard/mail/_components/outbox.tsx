"use client";

import { type FormEvent, useState } from "react";

import Link from "next/link";

import { Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { INTEGRATIONS_PATH } from "@/lib/google";
import { useSave } from "@/lib/use-save.client";
import { sendEmail } from "@/server/google-actions";

import { EmptyList, PageTitle } from "../../_components/stats";

interface SentEmail {
  id: string;
  to: string;
  subject: string;
  body: string;
  when: string;
}

/** Escrever e enviar pelo próprio Gmail, com o registro do que saiu pelo SIGRA. */
export function Outbox({
  connection,
  sent: stored,
  demo = false,
}: {
  connection?: { email: string; broken: boolean };
  sent: SentEmail[];
  /** Modo apresentação: enviar muda só a tela. */
  demo?: boolean;
}) {
  const { saving, run } = useSave();
  const [samples, setSamples] = useState(stored);
  const sent = demo ? samples : stored;
  const connected = connection && !connection.broken;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const email = { to: text("to"), subject: text("subject"), body: text("body") };
    if (!email.to || !email.subject || !email.body) {
      toast.error("Preencha o destinatário, o assunto e a mensagem.");
      return;
    }
    if (demo) {
      setSamples((list) => [{ ...email, id: `novo-${list.length + 1}`, when: "agora" }, ...list]);
      form.reset();
      return;
    }
    run(
      () => sendEmail(email),
      () => {
        form.reset();
        toast.success("E-mail enviado.");
      },
    );
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title="E-mail"
        description={`Os e-mails saem pelo seu Gmail. O SIGRA não lê a sua caixa de entrada.${demo ? " Na apresentação nada é enviado." : ""}`}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Novo e-mail</CardTitle>
            <CardDescription>
              {connected ? `Sai de ${connection.email}.` : "Ligue o seu Gmail para enviar pelo SIGRA."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {connected ? (
              <form onSubmit={submit} className="flex flex-col gap-4">
                <FieldGroup className="gap-3">
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="email-to">Para</FieldLabel>
                    <Input id="email-to" name="to" type="email" required maxLength={320} />
                  </Field>
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="email-subject">Assunto</FieldLabel>
                    <Input id="email-subject" name="subject" required maxLength={200} />
                  </Field>
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="email-body">Mensagem</FieldLabel>
                    <Textarea id="email-body" name="body" required maxLength={10_000} rows={8} />
                  </Field>
                </FieldGroup>
                <Button type="submit" disabled={saving} className="self-start">
                  <Send aria-hidden data-icon="inline-start" />
                  {saving ? "Enviando..." : "Enviar"}
                </Button>
              </form>
            ) : (
              <Button asChild>
                <Link href={INTEGRATIONS_PATH} prefetch={false}>
                  {connection ? "Reconectar em Integrações" : "Conectar em Integrações"}
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Enviados pelo SIGRA</h2>
          {sent.length === 0 ? (
            <EmptyList>Nenhum e-mail enviado por aqui ainda.</EmptyList>
          ) : (
            <ul className="bg-card divide-y rounded-lg border">
              {sent.map((item) => (
                <li key={item.id} className="p-3">
                  <details>
                    <summary className="cursor-pointer">
                      <span className="text-sm font-medium break-words">{item.subject}</span>
                      <span className="text-muted-foreground block text-xs break-words">
                        {item.to} · {item.when}
                      </span>
                    </summary>
                    <p className="text-muted-foreground mt-2 text-sm break-words whitespace-pre-wrap">{item.body}</p>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
