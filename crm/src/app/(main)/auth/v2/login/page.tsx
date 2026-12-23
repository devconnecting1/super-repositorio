import Link from "next/link";

import { Globe } from "lucide-react";
import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { LoginForm } from "../../_components/login-form";
import { GoogleButton } from "../../_components/social-auth/google-button";

export const metadata: Metadata = {
  title: "Tela de login com marca",
  description: "Conheça uma tela de login em duas colunas, com login social, e-mail e senha.",
  alternates: {
    canonical: "/auth/v2/login",
  },
};

export default function LoginV2() {
  return (
    <>
      <div className="mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-medium">Entre na sua conta</h1>
          <p className="text-muted-foreground text-sm">Informe seus dados para entrar.</p>
        </div>
        <div className="space-y-4">
          <GoogleButton className="w-full" />
          <div className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
            <span className="bg-background text-muted-foreground relative z-10 px-2">Ou continue com</span>
          </div>
          <LoginForm />
        </div>
      </div>

      <div className="absolute top-5 left-0 flex w-full justify-end px-10">
        <div className="text-muted-foreground text-sm">
          Ainda não tem conta?{" "}
          <Link prefetch={false} className="text-foreground" href="register">
            Cadastrar
          </Link>
        </div>
      </div>

      <div className="absolute bottom-5 left-0 flex w-full justify-between px-10">
        <div className="text-sm">{APP_CONFIG.copyright}</div>
        <div className="flex items-center gap-1 text-sm">
          <Globe className="text-muted-foreground size-4" />
          POR
        </div>
      </div>
    </>
  );
}
