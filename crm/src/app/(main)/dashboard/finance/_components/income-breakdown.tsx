import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function IncomeBreakdown() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal">Fontes de renda</CardTitle>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-1 md:grid-cols-3">
        <section className="isolate flex gap-[0.5px]">
          <Separator
            orientation="vertical"
            className="border-muted-foreground/50 mb-1 h-auto self-auto border-l border-dashed bg-transparent"
          />
          <div className="flex min-h-24 flex-1 flex-col justify-between">
            <div className="flex min-w-0 flex-col gap-1 px-1">
              <p className="text-muted-foreground text-xs leading-none wrap-break-word">Salário principal · 68%</p>
              <div className="text-lg leading-none tracking-tight">R$ 4.560,00</div>
            </div>
            <div className="bg-chart-3 -ml-0.5 h-5 rounded-sm" />
          </div>
        </section>

        <section className="isolate flex gap-[0.5px]">
          <Separator
            orientation="vertical"
            className="border-muted-foreground/50 mb-1 h-auto self-auto border-l border-dashed bg-transparent"
          />
          <div className="flex min-h-24 flex-1 flex-col justify-between">
            <div className="flex min-w-0 flex-col gap-1 px-1">
              <p className="text-muted-foreground text-xs leading-none wrap-break-word">Projetos freelance · 21%</p>
              <div className="text-lg leading-none tracking-tight">R$ 1.412,00</div>
            </div>
            <div className="bg-chart-3/75 -ml-0.5 h-5 rounded-sm" />
          </div>
        </section>

        <section className="isolate flex gap-[0.5px]">
          <Separator
            orientation="vertical"
            className="border-muted-foreground/50 mb-1 h-auto self-auto border-l border-dashed bg-transparent"
          />
          <div className="flex min-h-24 flex-1 flex-col justify-between">
            <div className="flex min-w-0 flex-col gap-1 px-1">
              <p className="text-muted-foreground text-xs leading-none wrap-break-word">Dividendos e juros · 11%</p>
              <div className="text-lg leading-none tracking-tight">R$ 765,00</div>
            </div>
            <div className="bg-chart-3/50 -ml-0.5 h-5 rounded-sm" />
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
