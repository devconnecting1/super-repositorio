import { cn } from "cn";
import { Check, ListTodo, MessageCircle, Moon, PanelLeftIcon, Search, Settings, Sun, Wallet } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { PersonFace } from "@/components/me";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

// As mesmas pessoas fictícias da imagem das telas largas.
const LATE = [
  { name: "Camila Rocha", detail: "R$ 500,00 · Venceu há 6 dias", charge: true },
  { name: "Rafael Moreira", detail: "R$ 290,00 · Venceu há 2 dias", charge: true },
  { name: "Juliana Castro", detail: "Enviar a proposta · era para ontem", charge: false },
];

/** Cópia parada do topo do Início no celular: a barra, o título e o quadro Hoje. Os botões só imitam os de verdade. */
export function PhonePanel() {
  const icon = buttonVariants({ size: "icon" });

  return (
    <>
      <div className="flex h-12 items-center justify-between border-b px-4">
        <div className="flex items-center gap-1">
          <span className="-ml-1 flex size-7 items-center justify-center">
            <PanelLeftIcon className="size-4" />
          </span>
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
          />
          <span className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <Search className="size-4" />
            Buscar
            <kbd className="bg-muted inline-flex h-5 items-center gap-1 rounded border px-1.5 text-[10px] font-medium">
              <span className="text-xs">⌘</span>J
            </kbd>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={icon}>
            <Settings className="size-4" />
          </span>
          <span className={icon}>
            <Sun className="hidden size-4 dark:block" />
            <Moon className="size-4 dark:hidden" />
          </span>
          <span className={icon}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="fill-primary-foreground size-4">
              <path d={siWhatsapp.path} />
            </svg>
          </span>
          <Avatar className="rounded-lg">
            <PersonFace name="Marina Duarte" />
          </Avatar>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {/* Não é um título de página: o da página inicial é o do SIGRA, lá em cima. */}
        <div className="space-y-2">
          <p className="text-3xl leading-none tracking-tight">Estúdio Ipê</p>
          <p className="text-muted-foreground text-sm">Dados de exemplo.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Hoje</CardTitle>
            <CardDescription>4 atrasados · 4 para hoje · 1 sem retorno</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="flex items-center gap-2 text-sm font-medium">
              Atrasado
              <Badge variant="destructive">4</Badge>
            </p>
            <ul className="divide-y">
              {LATE.map((item) => (
                <li key={item.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  {item.charge ? (
                    <Wallet className="text-muted-foreground size-4 shrink-0" />
                  ) : (
                    <ListTodo className="text-muted-foreground size-4 shrink-0" />
                  )}
                  <div className="min-w-0 grow basis-52">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-destructive text-xs">{item.detail}</p>
                  </div>
                  <div className="ml-7 flex items-center gap-2">
                    <span className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
                      <MessageCircle data-icon="inline-start" />
                      {item.charge ? "Cobrar" : "WhatsApp"}
                    </span>
                    {!item.charge && (
                      <span className={cn(buttonVariants({ size: "sm", variant: "secondary" }))}>
                        <Check data-icon="inline-start" />
                        Feito
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
