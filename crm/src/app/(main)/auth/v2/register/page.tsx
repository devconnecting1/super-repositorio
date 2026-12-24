import Link from "next/link";

import { Globe } from "lucide-react";
import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { RegisterForm } from "../../_components/register-form";
import { GoogleButton } from "../../_components/social-auth/google-button";

export const metadata: Metadata = {
  title: "Criar conta da empresa",
  description: "Cadastre a sua empresa no SIGRA para salvar clientes, cobranças e os módulos do seu segmento.",
  alternates: {
    canonical: "/auth/v2/register",
  },
};

export default function RegisterV2() {
  return (
    <>
      <div className="short:space-y-5 sm:short:w-[420px] mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-medium">Crie sua conta</h1>
          <p className="text-muted-foreground text-sm">Informe seus dados para se cadastrar.</p>
        </div>
        <div className="space-y-4">
          <GoogleButton className="w-full" />
          <div className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
            <span className="bg-background text-muted-foreground relative z-10 px-2">Ou continue com</span>
          </div>
          <RegisterForm />
        </div>
      </div>

      <div className="absolute top-5 left-0 flex w-full justify-end px-10">
        <div className="text-muted-foreground text-sm">
          Já tem uma conta?{" "}
          <Link prefetch={false} className="text-foreground" href="login">
            Entrar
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
