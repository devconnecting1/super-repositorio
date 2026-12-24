"use client";

import { Fragment, useState, useTransition } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PasswordStrength, usePasswordBox } from "@/components/password-strength";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { newPassword } from "@/lib/password";
import { acceptInvite } from "@/server/team-actions";

const formSchema = z
  .object({
    name: z.string().trim().min(1, { message: "Digite o seu nome." }).max(60, { message: "Use até 60 letras." }),
    email: z.email({ message: "Digite um e-mail válido." }),
    password: newPassword,
    confirmPassword: z.string().min(1, { message: "Repita a senha para confirmar." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não são iguais.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof formSchema>;

const FIELDS: { name: keyof Values; label: string; type: string; placeholder: string; autoComplete: string }[] = [
  { name: "name", label: "Seu nome", type: "text", placeholder: "Renata Alves", autoComplete: "name" },
  { name: "email", label: "E-mail", type: "email", placeholder: "voce@empresa.example", autoComplete: "email" },
  { name: "password", label: "Senha", type: "password", placeholder: "••••••••", autoComplete: "new-password" },
  {
    name: "confirmPassword",
    label: "Confirmar senha",
    type: "password",
    placeholder: "••••••••",
    autoComplete: "new-password",
  },
];

export function InviteForm({ token, name }: { token: string; name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sentTo, setSentTo] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { name, email: "", password: "", confirmPassword: "" },
  });

  const [yourName, email, password] = useWatch({ control: form.control, name: ["name", "email", "password"] });

  const box = usePasswordBox();

  function onSubmit({ confirmPassword: _, ...data }: Values) {
    startTransition(async () => {
      try {
        const result = await acceptInvite({ ...data, token });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        if (result.next === "confirmar-email") setSentTo(data.email);
        else router.push("/dashboard/default");
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  if (sentTo) {
    return (
      <p role="status" className="bg-muted/50 rounded-lg border p-3 text-center text-sm">
        Enviamos um link para {sentTo}. Abra esse e-mail para ativar o acesso.
      </p>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        {FIELDS.map((item) => (
          <Fragment key={item.name}>
            <Controller
              control={form.control}
              name={item.name}
              render={({ field, fieldState }) => (
                <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`invite-${item.name}`}>{item.label}</FieldLabel>
                  <Input
                    {...field}
                    id={`invite-${item.name}`}
                    type={item.type}
                    placeholder={item.placeholder}
                    autoComplete={item.autoComplete}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={item.name === "password" ? "invite-strength" : undefined}
                    {...(item.name === "password" ? box.field(field.onBlur) : {})}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            {item.name === "password" && (
              <PasswordStrength
                id="invite-strength"
                open={box.open}
                password={password}
                personal={[yourName, email.split("@")[0]]}
                className="-mt-2"
              />
            )}
          </Fragment>
        ))}
      </FieldGroup>
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? "Criando o acesso..." : "Entrar na equipe"}
      </Button>
      {/* Abrem em outra aba para não perder o que já foi digitado. */}
      <p className="text-muted-foreground text-center text-xs leading-5">
        Ao criar o acesso, você concorda com os{" "}
        <Link href="/termos" target="_blank" prefetch={false} className="text-foreground underline underline-offset-4">
          Termos de Uso
        </Link>{" "}
        e confirma que leu a{" "}
        <Link
          href="/privacidade"
          target="_blank"
          prefetch={false}
          className="text-foreground underline underline-offset-4"
        >
          Política de Privacidade
        </Link>
        .
      </p>
    </form>
  );
}
