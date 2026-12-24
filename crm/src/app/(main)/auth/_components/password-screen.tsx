import type { ReactNode } from "react";

import Link from "next/link";

import { Globe } from "lucide-react";

import { APP_CONFIG } from "@/config/app-config";
import { LOGIN_PATH } from "@/lib/auth-paths";

/** Moldura das telas de senha, no mesmo desenho das telas de entrar e de criar conta. */
export function PasswordScreen({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="mx-auto flex w-full flex-col justify-center space-y-8 sm:w-[350px]">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-medium text-balance">{title}</h1>
          <p className="text-muted-foreground text-sm text-pretty">{description}</p>
        </div>
        <div className="space-y-4">{children}</div>
      </div>

      <div className="absolute top-5 left-0 flex w-full justify-end px-10">
        <div className="text-muted-foreground text-sm">
          Lembrou a senha?{" "}
          <Link prefetch={false} className="text-foreground" href={LOGIN_PATH}>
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
