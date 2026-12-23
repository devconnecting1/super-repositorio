"use client";

import { addDays } from "date-fns";
import { Home, Receipt, Sparkles, Zap } from "lucide-react";
import { siApple, siMastercard } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { format } from "@/lib/date";
import { formatCurrency } from "@/lib/utils";

const now = new Date();

const upcomingPayments = [
  {
    id: 1,
    icon: Home,
    title: "Aluguel do apartamento",
    amount: 1200,
    date: `Vence em ${format(addDays(now, 2), "d 'de' MMMM 'de' yyyy")}`,
  },
  {
    id: 2,
    icon: Zap,
    title: "Conta de luz",
    amount: 75,
    date: `Vence em ${format(addDays(now, 2), "d 'de' MMMM 'de' yyyy")}`,
  },
  {
    id: 3,
    icon: Sparkles,
    title: "ChatGPT Plus",
    amount: 20,
    date: `Vence em ${format(addDays(now, 7), "d 'de' MMMM 'de' yyyy")}`,
  },
  {
    id: 4,
    icon: Receipt,
    title: "Fatura do cartão",
    amount: 420,
    date: `Vence em ${format(addDays(now, 9), "d 'de' MMMM 'de' yyyy")}`,
  },
];

export function CardOverview() {
  return (
    <Card className="shadow-xs">
      <CardHeader className="items-center">
        <CardTitle>Meu cartão</CardTitle>
        <CardDescription>1 de 4 cartões adicionados · Resumo do cartão principal e próximos pagamentos</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid w-full place-items-center">
            <div className="bg-primary relative flex aspect-8/5 w-full max-w-100 flex-col justify-between overflow-hidden rounded-xl p-6">
              <div className="flex items-start justify-between">
                <SimpleIcon icon={siApple} className="fill-primary-foreground size-5 sm:size-8" />
              </div>

              <div className="space-y-1">
                <p className="text-primary-foreground/90 font-mono text-sm tracking-[0.15em] sm:text-lg">
                  •••• •••• •••• 2301
                </p>
              </div>

              <div className="flex items-end justify-between">
                <div className="space-y-2">
                  <p className="text-primary-foreground font-mono text-sm font-medium tracking-wide uppercase">
                    Matheus Moraes
                  </p>
                  <div className="flex gap-6">
                    <div>
                      <p className="text-primary-foreground/80 text-[10px] tracking-wider uppercase">Validade</p>
                      <p className="text-primary-foreground/80 font-mono text-xs">06/30</p>
                    </div>
                    <div>
                      <p className="text-primary-foreground/80 text-[10px] tracking-wider uppercase">CVV</p>
                      <p className="text-primary-foreground/80 font-mono text-xs">•••</p>
                    </div>
                  </div>
                </div>
                <SimpleIcon icon={siMastercard} className="fill-primary-foreground/80 size-7 sm:size-10" />
              </div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Tipo de cartão</span>
              <span className="font-medium tabular-nums">Virtual</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Ciclo da fatura</span>
              <span className="font-medium tabular-nums">Todo dia 21</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Limite do cartão</span>
              <span className="font-medium tabular-nums">R$ 62.000,00</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Saldo disponível</span>
              <span className="font-medium tabular-nums">R$ 13.100,06</span>
            </div>
          </div>

          <div className="space-y-1">
            <Button className="w-full" size="sm">
              Gerenciar cartão
            </Button>

            <Button className="w-full" variant="outline" size="sm">
              Adicionar cartão
            </Button>
          </div>
          <Separator />

          <div className="space-y-4">
            <h6 className="text-muted-foreground text-sm uppercase">Próximos pagamentos</h6>

            <div className="space-y-4">
              {upcomingPayments.map((transaction) => (
                <div key={transaction.id} className="flex items-center gap-2">
                  <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-full">
                    <transaction.icon className="text-muted-foreground size-5" />
                  </div>
                  <div className="flex w-full items-end justify-between">
                    <div>
                      <p className="text-sm font-medium">{transaction.title}</p>
                      <p className="text-muted-foreground text-xs">{transaction.date}</p>
                    </div>
                    <div>
                      <span className="text-destructive text-sm leading-none font-medium tabular-nums">
                        {formatCurrency(transaction.amount, {
                          noDecimals: true,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button className="w-full" size="sm" variant="outline">
              Ver todos os pagamentos
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
