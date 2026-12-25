"use client";

import { useState } from "react";

import Link from "next/link";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CAPTURE_MESSAGE_MAX } from "@/lib/capture";
import { useSave } from "@/lib/use-save.client";
import { brazilWhatsApp } from "@/lib/whatsapp";
import { sendCapture } from "@/server/capture-actions";

const formSchema = z.object({
  name: z.string().trim().min(2, "Digite o seu nome."),
  phone: z.string().refine((value) => brazilWhatsApp(value) !== null, "Digite o DDD e o número."),
  message: z.string().max(CAPTURE_MESSAGE_MAX),
  website: z.string(),
});

type Values = z.infer<typeof formSchema>;

export function CaptureForm({ token, company }: { readonly token: string; readonly company: string }) {
  const { saving, run } = useSave();
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", phone: "", message: "", website: "" },
  });

  if (sent) {
    return (
      <p role="status" className="bg-muted/50 rounded-lg border p-4 text-sm break-words">
        Recebido! {company} vai chamar você no WhatsApp.
      </p>
    );
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((data) =>
        run(
          () => sendCapture({ token, ...data }),
          () => setSent(true),
        ),
      )}
      className="flex flex-col gap-4"
    >
      <FieldGroup className="gap-3">
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="capture-name">Nome</FieldLabel>
              <Input
                {...field}
                id="capture-name"
                autoComplete="name"
                maxLength={120}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="phone"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="capture-phone">WhatsApp</FieldLabel>
              <Input
                {...field}
                id="capture-phone"
                type="tel"
                autoComplete="tel"
                placeholder="DDD e número"
                maxLength={20}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="message"
          render={({ field }) => (
            <Field className="gap-1.5">
              <FieldLabel htmlFor="capture-message">Como podemos ajudar? (opcional)</FieldLabel>
              <Textarea {...field} id="capture-message" rows={3} maxLength={CAPTURE_MESSAGE_MAX} />
            </Field>
          )}
        />
        {/* Fora da tela e fora do Tab: só um robô preenche. */}
        <input
          {...form.register("website")}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] size-px"
        />
      </FieldGroup>
      <Button type="submit" disabled={saving}>
        {saving ? "Enviando..." : "Enviar"}
      </Button>
      <p className="text-muted-foreground text-xs">
        Ao enviar, {company} recebe o seu nome, WhatsApp e mensagem para falar com você.{" "}
        <Link href="/privacidade" prefetch={false} className="underline underline-offset-4">
          Privacidade
        </Link>
        .
      </p>
    </form>
  );
}
