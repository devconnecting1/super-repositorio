import Link from "next/link";

import { Command } from "lucide-react";
import type { Metadata } from "next";

import { LoginForm } from "../../_components/login-form";
import { GoogleButton } from "../../_components/social-auth/google-button";

export const metadata: Metadata = {
  title: "Tela de login dividida",
  description: "Conheça uma tela de login dividida, com e-mail e senha, login social e link de cadastro.",
  alternates: {
    canonical: "/auth/v1/login",
  },
};

export default function LoginV1() {
  return (
    <div className="flex min-h-dvh">
      <div className="bg-primary hidden lg:flex lg:w-1/3 lg:flex-col">
        <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <Command className="text-primary-foreground mx-auto size-12" />
            <div className="space-y-2">
              <h1 className="text-primary-foreground text-5xl font-light">Que bom te ver</h1>
              <p className="text-primary-foreground/80 text-xl">Entre para continuar</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-background flex w-full items-center justify-center p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <div className="font-medium tracking-tight">Entrar</div>
            <div className="text-muted-foreground mx-auto max-w-xl">
              Digite seu e-mail e sua senha. Vamos torcer para você lembrar deles desta vez.
            </div>
          </div>
          <div className="space-y-4">
            <LoginForm />
            <GoogleButton className="w-full" variant="outline" />
            <p className="text-muted-foreground text-center text-xs">
              Ainda não tem conta?{" "}
              <Link prefetch={false} href="register" className="text-primary">
                Cadastrar
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
