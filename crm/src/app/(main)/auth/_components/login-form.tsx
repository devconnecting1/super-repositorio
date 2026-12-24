"use client";

import { useEffect, useTransition } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FORGOT_PASSWORD_PATH, RETURN_PARAM, safeReturnPath } from "@/lib/auth-paths";
import { signIn } from "@/server/auth-actions";

const formSchema = z.object({
  email: z.email({ message: "Digite um e-mail válido." }),
  password: z.string().min(6, { message: "A senha precisa ter pelo menos 6 caracteres." }),
  remember: z.boolean(),
});

export function LoginForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
      remember: false,
    },
  });

  // Quem chega pelo link do e-mail de confirmação, ou acabou de criar uma senha nova.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("confirmado")) toast("E-mail confirmado. Entre com a sua senha.", { id: "confirmado" });
    if (params.get("senha") === "nova") toast("Senha nova salva. Entre com ela.", { id: "senha-nova" });
    if (params.get("conta") === "excluida") toast("A conta foi excluída.", { id: "conta-excluida" });
  }, []);

  function onSubmit(data: z.infer<typeof formSchema>) {
    startTransition(async () => {
      try {
        const result = await signIn(data);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        // Volta para a tela que a pessoa queria abrir antes de entrar.
        const wanted = new URLSearchParams(window.location.search).get(RETURN_PARAM);
        router.push(safeReturnPath(wanted) ?? "/dashboard/default");
      } catch {
        toast.error("Sem conexão com o servidor. Tente de novo.");
      }
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="login-email">E-mail</FieldLabel>
              <Input
                {...field}
                id="login-email"
                type="email"
                placeholder="voce@empresa.example"
                autoComplete="email"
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
              <FieldLabel htmlFor="login-password">Senha</FieldLabel>
              <Input
                {...field}
                id="login-password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              <div className="text-right text-sm">
                <Link
                  href={FORGOT_PASSWORD_PATH}
                  prefetch={false}
                  className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="remember"
          render={({ field, fieldState }) => (
            <Field orientation="horizontal" data-invalid={fieldState.invalid}>
              <Checkbox
                id="login-remember"
                name={field.name}
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                aria-invalid={fieldState.invalid}
              />
              <FieldContent>
                <FieldLabel htmlFor="login-remember" className="font-normal">
                  Manter conectado neste aparelho
                </FieldLabel>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </FieldContent>
            </Field>
          )}
        />
      </FieldGroup>
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}
