import Link from "next/link";

import { Command } from "lucide-react";
import type { Metadata } from "next";

import { RegisterForm } from "../../_components/register-form";
import { GoogleButton } from "../../_components/social-auth/google-button";

export const metadata: Metadata = {
  title: "Tela de cadastro dividida",
  description: "Conheça uma tela de cadastro dividida, com dados da conta, login social e link de entrada.",
  alternates: {
    canonical: "/auth/v1/register",
  },
};

export default function RegisterV1() {
  return (
    <div className="flex min-h-dvh">
      <div className="bg-background flex w-full items-center justify-center p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <div className="font-medium tracking-tight">Cadastrar</div>
            <div className="text-muted-foreground mx-auto max-w-xl">
              Preencha seus dados abaixo. Prometemos não perguntar o nome do seu primeiro bichinho (desta vez).
            </div>
          </div>
          <div className="space-y-4">
            <RegisterForm />
            <GoogleButton className="w-full" variant="outline" />
            <p className="text-muted-foreground text-center text-xs">
              Já tem uma conta?{" "}
              <Link prefetch={false} href="login" className="text-primary">
                Entrar
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="bg-primary hidden lg:flex lg:w-1/3 lg:flex-col">
        <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <Command className="text-primary-foreground mx-auto size-12" />
            <div className="space-y-2">
              <h1 className="text-primary-foreground text-5xl font-light">Boas-vindas!</h1>
              <p className="text-primary-foreground/80 text-xl">Você está no lugar certo.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
