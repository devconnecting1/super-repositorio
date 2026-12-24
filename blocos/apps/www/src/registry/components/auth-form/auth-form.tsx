"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Field, FieldGroup, FieldLabel, FieldSeparator } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { cn } from "cn";
import { CheckIcon, CircleIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

export type AuthMode = "entrar" | "criar" | "recuperar";
export type AuthResult = { error?: string; message?: string } | void;

export type AuthFormProps = {
  /** Nome do seu produto, mostrado no título. */
  product?: string;
  defaultMode?: AuthMode;
  onSignIn: (data: { email: string; password: string }) => AuthResult | Promise<AuthResult>;
  onSignUp?: (data: { name: string; email: string; password: string }) => AuthResult | Promise<AuthResult>;
  onResetPassword?: (data: { email: string }) => AuthResult | Promise<AuthResult>;
  onGoogle?: () => AuthResult | Promise<AuthResult>;
  className?: string;
};

const passwordRules = [
  { label: "8 caracteres ou mais", test: (value: string) => value.length >= 8 },
  { label: "Uma letra maiúscula", test: (value: string) => /\p{Lu}/u.test(value) },
  { label: "Uma letra minúscula", test: (value: string) => /\p{Ll}/u.test(value) },
  { label: "Um número", test: (value: string) => /\d/.test(value) },
  { label: "Um símbolo, como ! ou @", test: (value: string) => /[^\p{L}\d\s]/u.test(value) },
];

export function AuthForm({
  product,
  defaultMode = "entrar",
  onSignIn,
  onSignUp,
  onResetPassword,
  onGoogle,
  className,
}: AuthFormProps) {
  const id = useId();
  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ error?: string; message?: string }>({});

  const titles = {
    entrar: product ? `Entrar no ${product}` : "Entrar",
    criar: "Criar conta",
    recuperar: "Recuperar a senha",
  };
  const actions = { entrar: "Entrar", criar: "Criar conta", recuperar: "Enviar link" };

  function change(next: AuthMode) {
    setMode(next);
    setPassword("");
    setVisible(false);
    setFeedback({});
  }

  async function run(action: () => AuthResult | Promise<AuthResult>) {
    setPending(true);
    setFeedback({});
    try {
      setFeedback((await action()) ?? {});
    } catch {
      setFeedback({ error: "Não foi possível concluir agora. Tente de novo." });
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    if (mode === "recuperar") {
      void run(() => onResetPassword?.({ email }));
    } else if (mode === "criar") {
      if (!passwordRules.every((rule) => rule.test(password))) {
        setFeedback({ error: "A senha ainda não atende a todos os pontos da lista." });
        return;
      }
      void run(() => onSignUp?.({ name: String(data.get("name") ?? "").trim(), email, password }));
    } else {
      void run(() => onSignIn({ email, password }));
    }
  }

  return (
    <form
      data-slot="auth-form"
      onSubmit={submit}
      aria-label={titles[mode]}
      className={cn("w-full max-w-sm rounded-xl border bg-card p-5 text-card-foreground", className)}
    >
      <FieldGroup className="gap-4">
        <h2 className="text-lg font-medium tracking-tight">{titles[mode]}</h2>
        {onGoogle && mode !== "recuperar" && (
          <>
            <Button type="button" variant="outline" disabled={pending} onClick={() => void run(onGoogle)}>
              Continuar com Google
            </Button>
            <FieldSeparator>ou</FieldSeparator>
          </>
        )}
        {mode === "criar" && (
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Nome</FieldLabel>
            <Input id={`${id}-name`} name="name" autoComplete="name" required />
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor={`${id}-email`}>E-mail</FieldLabel>
          <Input id={`${id}-email`} name="email" type="email" autoComplete="email" required />
        </Field>
        {mode !== "recuperar" && (
          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor={`${id}-password`}>Senha</FieldLabel>
              {mode === "entrar" && onResetPassword && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0"
                  onClick={() => change("recuperar")}
                >
                  Esqueci a senha
                </Button>
              )}
            </div>
            <div className="relative">
              <Input
                id={`${id}-password`}
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={mode === "criar" ? "new-password" : "current-password"}
                aria-describedby={mode === "criar" ? `${id}-rules` : undefined}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={visible ? "Esconder a senha" : "Mostrar a senha"}
                aria-pressed={visible}
                onClick={() => setVisible((current) => !current)}
                className="absolute top-1/2 right-0.5 -translate-y-1/2"
              >
                {visible ? <EyeOffIcon /> : <EyeIcon />}
              </Button>
            </div>
            {mode === "criar" && (
              <ul id={`${id}-rules`} className="grid gap-1 text-xs text-muted-foreground">
                {passwordRules.map((rule) => {
                  const ok = rule.test(password);
                  const Icon = ok ? CheckIcon : CircleIcon;
                  return (
                    <li key={rule.label} className={cn("flex items-center gap-1.5", ok && "text-foreground")}>
                      <Icon aria-hidden="true" className="size-3" />
                      {rule.label}
                      <span className="sr-only">{ok ? ": ok" : ": falta"}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Field>
        )}
        {feedback.error && (
          <p role="alert" className="text-sm text-destructive">
            {feedback.error}
          </p>
        )}
        {feedback.message && (
          <p role="status" className="text-sm">
            {feedback.message}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending && <Spinner aria-label="Aguarde" />}
          {actions[mode]}
        </Button>
        {mode === "entrar" && onSignUp && (
          <p className="text-center text-sm text-muted-foreground">
            Ainda não tem conta?{" "}
            <Button type="button" variant="link" className="h-auto p-0" onClick={() => change("criar")}>
              Criar conta
            </Button>
          </p>
        )}
        {mode !== "entrar" && (
          <Button type="button" variant="link" className="h-auto self-center p-0" onClick={() => change("entrar")}>
            Voltar para entrar
          </Button>
        )}
      </FieldGroup>
    </form>
  );
}
