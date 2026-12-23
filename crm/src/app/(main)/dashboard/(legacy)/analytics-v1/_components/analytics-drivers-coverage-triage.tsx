import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DriversCoverageTriage() {
  const leverOptions = [
    {
      key: "deal",
      label: "+1 negócio empresarial",
      value: "+R$ 72.133 ponderados",
      context: "32% da diferença",
    },
    {
      key: "conversion",
      label: "+5 p.p. de conversão",
      value: "+R$ 49.182/mês",
      context: "22% da diferença",
    },
    {
      key: "cycle",
      label: "-4 d de ciclo",
      value: "+R$ 90.167/dia",
      context: "40% da diferença",
    },
  ] as const;

  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>Triagem de cobertura</CardTitle>
        <CardDescription>Escada de decisão deste ciclo de previsão</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="destructive" className="rounded-md font-medium">
            Em risco
          </Badge>
          <Badge variant="outline" className="font-medium tabular-nums">
            1,9x / 3,0x
          </Badge>
          <Badge variant="outline" className="font-medium tabular-nums">
            Faltam R$ 222.930
          </Badge>
          <Badge variant="outline" className="font-medium tabular-nums">
            4 negócios • previsão 10 d
          </Badge>
        </div>

        <p className="text-muted-foreground text-xs">
          Cobertura abaixo da meta. Priorize volume qualificado e um ciclo mais curto.
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {leverOptions.map((lever) => (
            <div key={lever.key} className="bg-muted/20 space-y-1 rounded-md border px-2.5 py-2">
              <p className="text-muted-foreground text-xs">{lever.label}</p>
              <p className="text-sm font-semibold tabular-nums">{lever.value}</p>
              <p className="text-muted-foreground text-xs">{lever.context}</p>
            </div>
          ))}
        </div>

        <div className="bg-muted/20 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-muted-foreground">
              Responsável: <span className="text-foreground font-medium">Leila Zanetti</span>
            </span>
            <span className="text-muted-foreground">
              Foco: <span className="text-foreground">principais negócios para cobrir a diferença</span>
            </span>
            <span className="text-muted-foreground">
              Prazo: <span className="text-foreground">antes da próxima reunião de previsão</span>
            </span>
          </div>
          <Button variant="secondary" size="sm" className="h-7 px-3 text-xs">
            Abrir os 5 principais
          </Button>
        </div>

        <div className="bg-muted/10 space-y-1 rounded-md border border-dashed px-3 py-2.5">
          <p className="text-muted-foreground text-xs">
            Caminho mais rápido: <span className="text-foreground font-medium">-4 d de ciclo</span> recupera 40% da
            diferença.
          </p>
          <p className="text-muted-foreground text-xs">
            Ordem de prioridade: <span className="text-foreground">tempo de ciclo</span> antes de volume novo.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
