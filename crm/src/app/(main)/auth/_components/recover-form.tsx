"use client";

import { useState, useTransition } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { APP_CONFIG } from "@/config/app-config";
import { requestPasswordReset } from "@/server/auth-actions";

const formSchema = z.object({
  email: z.email({ message: "Digite um e-mail válido." }),
});

export function RecoverForm() {
  const [pending, startTransition] = useTransition();
  const [sentTo, setSentTo] = useState("");
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: "" },
  });

  function onSubmit(data: z.infer<typeof formSchema>) {
    startTransition(async () => {
      try {
        const result = await requestPasswordReset(data);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setSentTo(data.email);
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  if (sentTo) {
    return (
      <>
        <p role="status" className="bg-muted/50 rounded-lg border p-3 text-center text-sm break-words">
          Se houver uma conta com {sentTo}, o link para criar a senha nova chega em alguns minutos. Olhe também a caixa
          de spam.
        </p>
        <Button type="button" variant="outline" className="w-full" onClick={() => setSentTo("")}>
          Pedir de novo
        </Button>
        <p className="text-muted-foreground text-center text-xs">
          Não chegou?{" "}
          <a
            href={APP_CONFIG.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            Fale pelo WhatsApp
          </a>
          .
        </p>
      </>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Controller
        control={form.control}
        name="email"
        render={({ field, fieldState }) => (
          <Field className="gap-1.5" data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="recover-email">E-mail</FieldLabel>
            <Input
              {...field}
              id="recover-email"
              type="email"
              placeholder="voce@empresa.example"
              autoComplete="email"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? "Enviando..." : "Enviar link"}
      </Button>
    </form>
  );
}
