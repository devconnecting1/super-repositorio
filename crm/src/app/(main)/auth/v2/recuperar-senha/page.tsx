import type { Metadata } from "next";

import { FORGOT_PASSWORD_PATH } from "@/lib/auth-paths";

import { PasswordScreen } from "../../_components/password-screen";
import { RecoverForm } from "../../_components/recover-form";

export const metadata: Metadata = {
  title: "Esqueci minha senha",
  description: "Receba por e-mail o link para criar uma senha nova no SIGRA.",
  alternates: {
    canonical: FORGOT_PASSWORD_PATH,
  },
};

export default function ForgotPasswordPage() {
  return (
    <PasswordScreen title="Esqueci minha senha" description="Digite o e-mail da sua conta e enviamos um link.">
      <RecoverForm />
    </PasswordScreen>
  );
}
