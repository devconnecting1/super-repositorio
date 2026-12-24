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
import { FORGOT_PASSWORD_PATH, LOGIN_PATH } from "@/lib/auth-paths";
import { newPassword } from "@/lib/password";
import { setNewPassword } from "@/server/auth-actions";

/** O que veio no endereço do link do e-mail. */
export type RecoveryLink = { kind: "token" | "code"; value: string };

const formSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, { message: "Repita a senha para confirmar." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não são iguais.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof formSchema>;

const FIELDS: { name: keyof Values; label: string }[] = [
  { name: "password", label: "Senha nova" },
  { name: "confirmPassword", label: "Confirmar senha nova" },
];

/** Aviso de link que não serve mais, com o caminho para pedir outro. */
export function DeadLink({ message }: { message: string }) {
  return (
    <>
      <p role="alert" className="bg-muted/50 rounded-lg border p-3 text-center text-sm">
        {message}
      </p>
      <Button asChild className="w-full">
        <Link href={FORGOT_PASSWORD_PATH} prefetch={false}>
          Pedir outro link
        </Link>
      </Button>
    </>
  );
}

export function NewPasswordForm({ link }: { link: RecoveryLink }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dead, setDead] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const password = useWatch({ control: form.control, name: "password" });

  const box = usePasswordBox();

  function onSubmit({ password }: Values) {
    startTransition(async () => {
      try {
        const result = await setNewPassword({ password, link });
        if (!result.ok) {
          if (result.expired) setDead(result.error);
          else toast.error(result.error);
          return;
        }
        router.replace(`${LOGIN_PATH}?senha=nova`);
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  if (dead) return <DeadLink message={dead} />;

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
                  <FieldLabel htmlFor={`new-${item.name}`}>{item.label}</FieldLabel>
                  <Input
                    {...field}
                    id={`new-${item.name}`}
                    type="password"
                    placeholder="••••••••"
                    autoComplete="new-password"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={item.name === "password" ? "new-strength" : undefined}
                    {...(item.name === "password" ? box.field(field.onBlur) : {})}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            {item.name === "password" && (
              <PasswordStrength id="new-strength" open={box.open} password={password} className="-mt-2" />
            )}
          </Fragment>
        ))}
      </FieldGroup>
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Salvar senha nova"}
      </Button>
    </form>
  );
}
