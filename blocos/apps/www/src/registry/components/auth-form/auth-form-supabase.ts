import type { AuthError, SupabaseClient } from "@supabase/supabase-js";

import type { AuthFormProps } from "./auth-form";

const messages: Record<string, string> = {
  invalid_credentials: "E-mail ou senha não conferem.",
  email_not_confirmed: "Confirme o e-mail antes de entrar.",
  user_already_exists: "Já existe uma conta com esse e-mail.",
  weak_password: "Essa senha é fraca. Use uma mais forte.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
  over_email_send_rate_limit: "Muitos e-mails enviados. Espere um pouco.",
};

function failure(error: AuthError) {
  return { error: messages[error.code ?? ""] ?? "Não foi possível concluir. Tente de novo." };
}

/**
 * Liga o formulário no login do Supabase.
 *
 * `<AuthForm {...supabaseAuth(supabase, { redirectTo: `${location.origin}/painel` })} />`
 *
 * Para o botão do Google, ative o provedor no Supabase e passe `google: true`.
 */
export function supabaseAuth(
  client: SupabaseClient,
  { redirectTo, google = false, onSignedIn }: { redirectTo?: string; google?: boolean; onSignedIn?: () => void } = {},
): Pick<AuthFormProps, "onSignIn" | "onSignUp" | "onResetPassword" | "onGoogle"> {
  return {
    async onSignIn({ email, password }) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) return failure(error);
      onSignedIn?.();
    },
    async onSignUp({ name, email, password }) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: redirectTo },
      });
      if (error) return failure(error);
      if (!data.session) return { message: "Conta criada. Confira seu e-mail para confirmar." };
      onSignedIn?.();
    },
    async onResetPassword({ email }) {
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return failure(error);
      // A mesma resposta com ou sem conta, para não revelar quem está cadastrado.
      return { message: "Se esse e-mail tiver conta, o link chega em alguns minutos." };
    },
    onGoogle: google
      ? async () => {
          const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
          if (error) return failure(error);
        }
      : undefined,
  };
}
