import Link from "next/link";

import { Globe } from "lucide-react";
import type { Metadata } from "next";

import { APP_CONFIG } from "@/config/app-config";

import { LoginForm } from "../../_components/login-form";

export const metadata: Metadata = {
  title: "Entrar na conta",
  description: "Entre com e-mail e senha na conta da sua empresa no SIGRA.",
  alternates: {
    canonical: "/auth/v2/login",
  },
};

export default function LoginV2() {
  return (
    <>
      <div className="short:space-y-5 mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-medium">Entre na sua conta</h1>
          <p className="text-muted-foreground text-sm">Informe seus dados para entrar.</p>
        </div>
        <LoginForm />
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
