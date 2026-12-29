import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { githubLogin, isCodeConfigured } from "@/lib/admin";

function errorMessages(erro: string | undefined) {
  return {
    github:
      (erro === "github" && "O login com o GitHub não foi concluído. Tente de novo.") ||
      (erro === "conta" && "Essa conta do GitHub não tem acesso."),
    code: (erro === "1" && "Código incorreto.") || (erro === "espera" && "Muitas tentativas. Espere 15 minutos."),
  };
}

/** As entradas da visão de administrador: o código e, quando configurado, o GitHub. */
export function AdminAccess({ erro, signedIn }: { erro?: string; signedIn: boolean }) {
  const withGithub = githubLogin() !== null;
  const errors = errorMessages(erro);

  return (
    <>
      {/* O botão do GitHub só existe aqui: nenhuma tela do cliente leva a ele. */}
      {withGithub && !signedIn ? (
        <form action="/admin/github" method="post" className="flex flex-col gap-2">
          <Button type="submit">Entrar com o GitHub</Button>
          {errors.github ? <FieldError>{errors.github}</FieldError> : null}
        </form>
      ) : null}

      {isCodeConfigured() ? (
        <form action="/admin/entrar" method="post" className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={Boolean(errors.code)}>
              <FieldLabel htmlFor="codigo">Código</FieldLabel>
              <Input id="codigo" name="codigo" type="password" autoComplete="current-password" required />
              {errors.code ? <FieldError>{errors.code}</FieldError> : null}
            </Field>
          </FieldGroup>
          <Button type="submit" variant={withGithub ? "outline" : "default"}>
            {withGithub ? "Entrar com o código" : "Entrar"}
          </Button>
        </form>
      ) : null}
    </>
  );
}

export function isAdminConfigured() {
  return githubLogin() !== null || isCodeConfigured();
}
