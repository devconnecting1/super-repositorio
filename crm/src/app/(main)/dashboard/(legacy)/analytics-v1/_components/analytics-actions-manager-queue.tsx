import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

const NEXT_INTERVENTIONS = [
  {
    dealId: "OPP-489",
    priority: "Escalar",
    owner: "Leila Zanetti",
    risk: 81,
    recommendation: "Participar da próxima ligação e refazer o plano de fechamento.",
  },
  {
    dealId: "OPP-475",
    priority: "Orientar",
    owner: "Omar Alves",
    risk: 76,
    recommendation: "Revisar a estratégia do negócio e destravar a saída da etapa.",
  },
  {
    dealId: "OPP-447",
    priority: "Orientar",
    owner: "Sofia Batista",
    risk: 75,
    recommendation: "Revisar a estratégia do negócio e destravar a saída da etapa.",
  },
] as const;

export function ActionsManagerQueue() {
  return (
    <Card className="h-full shadow-xs">
      <CardHeader>
        <CardTitle>Fila de ações da gestão</CardTitle>
        <CardDescription>Escalar, orientar e refazer a previsão antes da reunião de fechamento</CardDescription>
      </CardHeader>

      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex h-full flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <StatCard label="Negócios acionáveis" value="7" />
            <StatCard label="Receita em jogo" value={formatCurrency(811000, { noDecimals: true })} mono />
            <StatCard label="Responsáveis envolvidos" value="3" />
            <StatCard label="Risco mediano" value="72" mono />
          </div>

          <div className="bg-muted/20 space-y-2 rounded-md border px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs">Tipos de intervenção</p>
              <Badge variant="outline" className="h-5 px-2 text-[11px] tabular-nums">
                Escalar {formatCurrency(174000, { noDecimals: true })}
              </Badge>
            </div>
            <div className="space-y-1.5">
              <div className="bg-background/70 flex items-center justify-between rounded-md border px-2.5 py-1.5">
                <span className="text-xs">Escalar</span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  1 negócio · 14% · {formatCurrency(174000, { noDecimals: true })}
                </span>
              </div>
              <div className="bg-background/70 flex items-center justify-between rounded-md border px-2.5 py-1.5">
                <span className="text-xs">Orientar</span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  4 negócios · 57% · {formatCurrency(478000, { noDecimals: true })}
                </span>
              </div>
              <div className="bg-background/70 flex items-center justify-between rounded-md border px-2.5 py-1.5">
                <span className="text-xs">Refazer previsão</span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  2 negócios · 29% · {formatCurrency(159000, { noDecimals: true })}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-muted/20 space-y-2 rounded-md border px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-xs">Foco da gestão</p>
              <span className="text-muted-foreground text-xs tabular-nums">Neste ciclo de previsão</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="bg-background/70 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5">
                <span>Fila de orientação</span>
                <span className="text-muted-foreground tabular-nums">
                  4 negócios · {formatCurrency(478000, { noDecimals: true })}
                </span>
              </div>

              <div className="bg-background/70 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5">
                <span>Responsável principal</span>
                <span className="text-muted-foreground tabular-nums">Leila Zanetti · 3 negócios</span>
              </div>

              <div className="bg-background/70 flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5">
                <span>Funil parado</span>
                <span className="text-muted-foreground tabular-nums">
                  8 negócios · {formatCurrency(1151000, { noDecimals: true })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-2">
            <p className="text-muted-foreground text-xs">Próximas intervenções</p>

            {NEXT_INTERVENTIONS.map((item) => (
              <div key={`${item.priority}-${item.dealId}`} className="space-y-1 rounded-md border px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{item.dealId}</span>
                  <Badge variant="outline" className="h-5 px-2 text-[11px]">
                    {item.priority}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs">
                  {item.owner} · {item.risk} risco
                </p>
                <p className="text-xs">{item.recommendation}</p>
              </div>
            ))}
          </div>

          <div className="bg-muted/20 flex items-center justify-between gap-2 rounded-md border px-3 py-2">
            <span className="text-muted-foreground text-xs">Sem ação definida</span>
            <span className="text-xs font-medium tabular-nums">3 negócios</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-muted/20 rounded-md border px-2.5 py-2">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={mono ? "text-base font-semibold tabular-nums" : "text-base font-semibold"}>{value}</p>
    </div>
  );
}
