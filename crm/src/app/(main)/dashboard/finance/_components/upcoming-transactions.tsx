"use client";

import { addDays, set } from "date-fns";
import { ChevronRight, Zap } from "lucide-react";
import { siClaude, siLinear, siResend } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { format } from "@/lib/date";

const transactions = [
  {
    id: 1,
    title: "Assinatura Claude Pro",
    date: format(set(addDays(new Date(), 2), { hours: 14, minutes: 45 }), "HH:mm '•' d 'de' MMMM 'de' yyyy"),
    icon: siClaude,
  },
  {
    id: 2,
    title: "Plano Resend Pro",
    date: format(set(addDays(new Date(), 4), { hours: 7, minutes: 0 }), "HH:mm '•' d 'de' MMMM 'de' yyyy"),
    icon: siResend,
  },
  {
    id: 3,
    title: "Plano Linear Plus",
    date: format(set(addDays(new Date(), 10), { hours: 7, minutes: 0 }), "HH:mm '•' d 'de' MMMM 'de' yyyy"),
    icon: siLinear,
  },
];

export function UpcomingTransactions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal">Próximas contas e pagamentos</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-baseline text-3xl leading-none tracking-tight">
              <span className="font-normal">R$ 1.245</span>
              <span className="text-muted-foreground text-xl">.00</span>
            </h2>
            <p className="text-muted-foreground text-sm leading-none">
              Você tem <span className="text-foreground font-medium">3</span> contas vencendo neste mês
            </p>
          </div>
          <div className="border-border bg-muted/70 flex w-max items-center gap-2 rounded-md border px-2 py-1.5 text-sm">
            <Zap className="fill-primary text-primary size-4" />
            <span className="text-muted-foreground">
              O débito automático vai pagar <span className="text-foreground font-medium">R$ 145,00</span> hoje
            </span>
          </div>
        </div>

        <ItemGroup>
          {transactions.map((transaction) => (
            <Item key={transaction.id} variant="outline" size="xs">
              <ItemMedia>
                <div className="bg-background grid size-9 place-items-center rounded-md border">
                  <SimpleIcon icon={transaction.icon} />
                </div>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{transaction.title}</ItemTitle>
                <ItemDescription>{transaction.date}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRight className="text-muted-foreground size-5" />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
