"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

export function IncomeReliability() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Estabilidade da renda</CardTitle>
        <CardDescription>O quanto sua renda tem sido constante.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Separator />
        <div className="space-y-0.5">
          <p className="text-xl font-medium">Alta estabilidade</p>
          <p className="text-muted-foreground text-xs">Com base nos últimos 6 meses de renda</p>
        </div>
        <Separator />
        <div className="flex justify-between">
          <div className="space-y-0.5">
            <p className="text-lg font-medium">Renda fixa</p>
            <p className="text-muted-foreground text-xs">Recorrente · previsível</p>
          </div>
          <p className="text-lg font-medium">{formatCurrency(90000, { noDecimals: true })}</p>
        </div>
        <Separator />
        <div className="flex justify-between">
          <div className="space-y-0.5">
            <p className="text-lg font-medium">Renda variável</p>
            <p className="text-muted-foreground text-xs">Fontes que oscilam</p>
          </div>
          <p className="text-lg font-medium">{formatCurrency(46500, { noDecimals: true })}</p>
        </div>
        <Separator />
        <p className="text-muted-foreground text-xs">
          Tendência de constância: <span className="text-primary font-medium">Estável</span>
        </p>
      </CardContent>
    </Card>
  );
}
