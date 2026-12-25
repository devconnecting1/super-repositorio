"use client";

import { useState, useTransition } from "react";

import Link from "next/link";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PasswordStrength, usePasswordBox } from "@/components/password-strength";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAccount } from "@/lib/account-context.client";
import { FORGOT_PASSWORD_PATH } from "@/lib/auth-paths";
import { newPassword } from "@/lib/password";
import { changePassword } from "@/server/account-actions";

import { SettingsActions, SettingsSection } from "../../_components/settings/settings-form";

const formSchema = z
  .object({
    current: z.string().min(1, { message: "Digite a senha atual." }),
    password: newPassword,
    confirmPassword: z.string().min(1, { message: "Repita a senha para confirmar." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não são iguais.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof formSchema>;

const FIELDS: { name: keyof Values; label: string; autoComplete: string }[] = [
  { name: "current", label: "Senha atual", autoComplete: "current-password" },
  { name: "password", label: "Senha nova", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirmar senha nova", autoComplete: "new-password" },
];

const EMPTY: Values = { current: "", password: "", confirmPassword: "" };

export function PasswordCard() {
  const account = useAccount();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState("");
  const form = useForm<Values>({ resolver: zodResolver(formSchema), defaultValues: EMPTY });
  const password = useWatch({ control: form.control, name: "password" });
  const box = usePasswordBox();
  if (!account) return null;

  function onSubmit({ current, password }: Values) {
    setFailure("");
    if (account?.presentation) return void toast.info("Na apresentação nada é salvo.");
    startTransition(async () => {
      try {
        const result = await changePassword({ current, password });
        if (!result.ok) return setFailure(result.error);
        form.reset(EMPTY);
        if (result.warning) toast.warning(result.warning);
        else toast.success("Senha trocada. Os outros aparelhos foram desconectados.");
      } catch {
        setFailure("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="divide-y">
      <SettingsSection title="Senha" description="Ao trocar, os outros aparelhos são desconectados. Este continua.">
        <FieldGroup>
          <div className="grid gap-4 @md/field-group:grid-cols-2 @md/field-group:items-start">
            {FIELDS.map((item) => (
              <Controller
                key={item.name}
                control={form.control}
                name={item.name}
                render={({ field, fieldState }) => (
                  <Field
                    // A senha atual fica sozinha na linha; a nova e a confirmação, lado a lado.
                    className={cn("gap-1.5", item.name === "current" && "col-span-full max-w-sm")}
                    data-invalid={fieldState.invalid}
                  >
                    <FieldLabel htmlFor={`password-${item.name}`}>{item.label}</FieldLabel>
                    <Input
                      {...field}
                      id={`password-${item.name}`}
                      type="password"
                      autoComplete={item.autoComplete}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={item.name === "password" ? "password-strength" : undefined}
                      {...(item.name === "password" ? box.field(field.onBlur) : {})}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    {item.name === "password" && (
                      <PasswordStrength
                        id="password-strength"
                        open={box.open}
                        password={password}
                        personal={[account.name, account.company, account.email.split("@")[0]]}
                      />
                    )}
                  </Field>
                )}
              />
            ))}
          </div>
          {failure && <FieldError>{failure}</FieldError>}
        </FieldGroup>
      </SettingsSection>
      <SettingsActions>
        <Link href={FORGOT_PASSWORD_PATH} prefetch={false} className="text-muted-foreground mr-auto text-sm underline">
          Não lembro a atual
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Trocando..." : "Trocar senha"}
        </Button>
      </SettingsActions>
    </form>
  );
}
