import type { ReactNode } from "react";

import Link from "next/link";
import { redirect } from "next/navigation";

import { Check, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";

import { AppLogo } from "@/components/app-logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { AI_OP_NAMES, allowedOps, companyModules, knownApp } from "@/lib/ai";
import { AI_PATH } from "@/lib/settings";
import { decideConsent } from "@/server/ai-actions";
import { getSession, requireAccount } from "@/server/session";

export const metadata: Metadata = {
  title: "Autorizar app de IA",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  expirou: "O pedido passou do tempo. Volte ao app de IA e conecte de novo.",
  sessao: "A sua sessão terminou. Entre de novo e conecte pelo app de IA.",
  desconhecido: "O SIGRA não reconhece o endereço deste app, então não dá para autorizar.",
  desligada: "A IA está desligada nesta empresa.",
  codigo: "Nesta conta, digite antes o código do administrador no SIGRA e conecte de novo pelo app de IA.",
  erro: "Não consegui autorizar. Tente de novo.",
};

function Screen({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <main className="bg-muted/40 flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <AppLogo className="text-primary mb-2 size-8" />
          <CardTitle>
            <h1 className="text-xl">{title}</h1>
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        {children}
      </Card>
    </main>
  );
}

function Home() {
  return (
    <CardFooter>
      <Button asChild variant="outline">
        <Link href="/dashboard/default" prefetch={false}>
          Ir para o SIGRA
        </Link>
      </Button>
    </CardFooter>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string | string[]; erro?: string | string[] }>;
}) {
  await requireAccount();
  const { authorization_id: authorizationId, erro } = await searchParams;
  const session = await getSession();
  const invalid = typeof authorizationId !== "string" || !/^[\w-]{10,100}$/.test(authorizationId);
  if (!session || invalid) {
    return (
      <Screen title="Nada para autorizar" description="Comece pela conexão dentro do app de IA.">
        <Home />
      </Screen>
    );
  }
  const { account, supabase } = session;
  const problem = typeof erro === "string" && Object.hasOwn(ERRORS, erro) ? ERRORS[erro] : undefined;

  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error || !data) {
    return (
      <Screen title="Pedido vencido" description={problem ?? ERRORS.expirou}>
        <Home />
      </Screen>
    );
  }
  // Já autorizado antes: só volta para o app.
  if (!("authorization_id" in data)) redirect(data.redirect_url);

  const app = knownApp(data.redirect_uri);
  const settings = await supabase
    .from("ai_settings")
    .select("enabled, permissions")
    .eq("company_id", account.companyId);
  const [config] = settings.data ?? [];
  const enabled = config?.enabled === true;
  const modules = enabled
    ? companyModules(account.segment, account.teamSize, account.hiddenModules).flatMap((module) => {
        const ops = allowedOps(config.permissions, module);
        return ops.size ? [{ label: module.label, ops: [...ops].map((op) => AI_OP_NAMES[op].toLowerCase()) }] : [];
      })
    : [];

  return (
    <Screen
      title={app ? `Permitir ${app.app}?` : "App não reconhecido"}
      description={
        <>
          Um app que se apresenta como <strong className="text-foreground">{data.client.name}</strong> quer usar o SIGRA
          de <strong className="text-foreground">{account.company}</strong> como você ({account.email}).
        </>
      }
    >
      <CardContent className="flex flex-col gap-4">
        {problem && (
          <Alert variant="destructive">
            <ShieldAlert aria-hidden />
            <AlertTitle>{problem}</AlertTitle>
          </Alert>
        )}

        {!app && (
          <Alert variant="destructive">
            <ShieldAlert aria-hidden />
            <AlertTitle>Não autorize</AlertTitle>
            <AlertDescription>
              O acesso iria para um endereço que o SIGRA não conhece. Se você não pediu isto, só recuse.
            </AlertDescription>
          </Alert>
        )}

        {app && !enabled && (
          <Alert>
            <ShieldAlert aria-hidden />
            <AlertTitle>A IA está desligada nesta empresa</AlertTitle>
            <AlertDescription>
              {account.role === "owner" ? (
                <Link href={AI_PATH} prefetch={false}>
                  Ligar em Configurações, Assistentes de IA
                </Link>
              ) : (
                "Peça ao dono da conta para ligar em Configurações."
              )}
              {account.role === "owner" && " Depois, conecte de novo pelo app."}
            </AlertDescription>
          </Alert>
        )}

        {app && enabled && (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Ele vai poder</p>
              {modules.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nada por enquanto: nenhum módulo está liberado.</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {modules.map((module) => (
                    <li key={module.label} className="flex gap-2 text-sm">
                      <Check aria-hidden className="text-primary mt-0.5 size-4 shrink-0" />
                      <span>
                        <span className="font-medium">{module.label}:</span> {module.ops.join(", ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-muted-foreground text-sm">
              Este é o máximo: um endereço só de leitura, ou só de algumas partes, recebe menos. O que ele ler vai para
              a empresa do app e segue as regras dela. Volta para{" "}
              <strong className="text-foreground">{app.host}</strong>. Só permita se foi você que começou esta conexão
              agora.
            </p>
          </>
        )}
      </CardContent>
      <CardFooter className="justify-end gap-3">
        <form action={decideConsent.bind(null, authorizationId, false)}>
          <Button type="submit" variant="outline">
            Não permitir
          </Button>
        </form>
        {app && enabled && (
          <form action={decideConsent.bind(null, authorizationId, true)}>
            <Button type="submit">Permitir</Button>
          </form>
        )}
      </CardFooter>
    </Screen>
  );
}
