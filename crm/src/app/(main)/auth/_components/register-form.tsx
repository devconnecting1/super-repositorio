"use client";

import { Fragment, useState, useTransition } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PasswordStrength, usePasswordBox } from "@/components/password-strength";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { newPassword } from "@/lib/password";
import { signUp } from "@/server/auth-actions";

const formSchema = z
  .object({
    name: z.string().trim().min(1, { message: "Digite o seu nome." }).max(60, { message: "Use até 60 letras." }),
    company: z
      .string()
      .trim()
      .min(1, { message: "Digite o nome da empresa." })
      .max(120, { message: "Use até 120 letras." }),
    email: z.email({ message: "Digite um e-mail válido." }),
    password: newPassword,
    confirmPassword: z.string().min(1, { message: "Repita a senha para confirmar." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não são iguais.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof formSchema>;

const FIELDS: {
  name: keyof Values;
  label: string;
  type: string;
  placeholder: string;
  autoComplete: string;
  /** Ocupa a linha inteira quando os campos ficam em duas colunas. */
  wide?: boolean;
}[] = [
  { name: "name", label: "Seu nome", type: "text", placeholder: "Marina Duarte", autoComplete: "name" },
  { name: "company", label: "Empresa", type: "text", placeholder: "Estúdio Ipê", autoComplete: "organization" },
  {
    name: "email",
    label: "E-mail",
    type: "email",
    placeholder: "voce@empresa.example",
    autoComplete: "email",
    wide: true,
  },
  { name: "password", label: "Senha", type: "password", placeholder: "••••••••", autoComplete: "new-password" },
  {
    name: "confirmPassword",
    label: "Confirmar senha",
    type: "password",
    placeholder: "••••••••",
    autoComplete: "new-password",
  },
];

export function RegisterForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sentTo, setSentTo] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      company: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const [name, company, email, password] = useWatch({
    control: form.control,
    name: ["name", "company", "email", "password"],
  });

  const box = usePasswordBox();

  function onSubmit({ confirmPassword: _, ...data }: Values) {
    startTransition(async () => {
      try {
        const result = await signUp(data);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        form.reset();
        if (result.next === "confirmar-email") setSentTo(data.email);
        else router.push("/boas-vindas");
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  if (sentTo) {
    return (
      <p role="status" className="bg-muted/50 rounded-lg border p-3 text-center text-sm">
        Enviamos um link para {sentTo}. Abra esse e-mail para ativar a conta.
      </p>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {/* Tela larga e baixa: nome/empresa e senha/confirmação lado a lado, para caber sem rolar. */}
      <FieldGroup className="short:gap-3 sm:short:grid sm:short:grid-cols-2 gap-4">
        {FIELDS.map((item) => (
          <Fragment key={item.name}>
            <Controller
              control={form.control}
              name={item.name}
              render={({ field, fieldState }) => (
                <Field className={cn("gap-1.5", item.wide && "sm:short:col-span-2")} data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`register-${item.name}`}>{item.label}</FieldLabel>
                  <Input
                    {...field}
                    id={`register-${item.name}`}
                    type={item.type}
                    placeholder={item.placeholder}
                    autoComplete={item.autoComplete}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={item.name === "password" ? "register-strength" : undefined}
                    {...(item.name === "password" ? box.field(field.onBlur) : {})}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            {item.name === "password" && (
              <PasswordStrength
                id="register-strength"
                open={box.open}
                password={password}
                personal={[name, company, email.split("@")[0]]}
                className="short:-mt-1 sm:short:order-last sm:short:col-span-2 -mt-2"
              />
            )}
          </Fragment>
        ))}
      </FieldGroup>
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? "Criando a conta..." : "Cadastrar"}
      </Button>
      {/* Abrem em outra aba para não perder o que já foi digitado. */}
      <p className="text-muted-foreground text-center text-xs leading-5">
        Ao criar a conta, você concorda com os{" "}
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
