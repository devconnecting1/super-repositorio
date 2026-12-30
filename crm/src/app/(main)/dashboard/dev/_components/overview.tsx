// O Início do segmento do desenvolvedor: o SIGRA inteiro em números e o que está pedindo atenção.
import Link from "next/link";

import { ArrowRight } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DevOverview } from "@/lib/developer";
import { formatCurrency } from "@/lib/utils";
import { readOverview } from "@/server/developer";

import { Bars, StatCard } from "../../_components/stats";
import { developerAttention, GB, LIMITS_PATH, MB } from "./attention";
import { DevPage, Meter, numberText, Stats } from "./panel";

const weekDay = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`;

async function Overview({ data }: { data: DevOverview }) {
  const { todo, server } = await developerAttention(data);
  return (
    <>
      <Stats>
        <StatCard
          label="Contas"
          value={numberText(data.accounts)}
          hint={`${numberText(data.accounts_7d)} nos últimos 7 dias`}
          href="/dashboard/dev/contas"
        />
        <StatCard label="Empresas" value={numberText(data.companies)} href="/dashboard/dev/empresas" />
        <StatCard
          label="Assinantes"
          value={numberText(data.subscribers)}
          hint={`${numberText(data.trials)} em teste grátis`}
          href="/dashboard/dev/receita"
        />
        <StatCard label="Receita por mês" value={formatCurrency(data.monthly_revenue)} href="/dashboard/dev/receita" />
        <StatCard label="Entraram em 7 dias" value={numberText(data.signed_in_7d)} href="/dashboard/dev/contas" />
        <StatCard label="Erros em aberto" value={numberText(data.open_errors)} href="/dashboard/admin/erros" />
        <StatCard label="Feedback em aberto" value={numberText(data.open_feedback)} href="/dashboard/admin/feedback" />
        <StatCard
          label="Faturas atrasadas"
          value={numberText(data.late_invoices)}
          href="/dashboard/admin/assinaturas"
        />
      </Stats>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Precisa de você</CardTitle>
          </CardHeader>
          <CardContent>
            {todo.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nada pedindo atenção agora.</p>
            ) : (
              <ul className="divide-y">
                {todo.map((item) => (
                  <li key={item.text}>
                    <Link
                      href={item.href}
                      prefetch={false}
                      className="hover:bg-muted/50 focus-visible:ring-ring/50 flex items-center justify-between gap-3 rounded-md py-2 text-sm outline-none focus-visible:ring-3"
                    >
                      {item.text}
                      <ArrowRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contas novas por semana</CardTitle>
          </CardHeader>
          <CardContent>
            <Bars
              items={data.weeks.map((week) => ({ label: `A partir de ${weekDay(week.start)}`, value: week.total }))}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Servidor: {server.name}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 md:grid-cols-2">
            <Meter label="Banco de dados" used={data.database_bytes} total={server.database_mb * MB} />
            <Meter label="Fotos e arquivos" used={data.storage_bytes} total={server.storage_gb * GB} />
            <Link
              href={LIMITS_PATH}
              prefetch={false}
              className="text-sm underline underline-offset-4 md:col-span-2 md:justify-self-start"
            >
              Ver os limites de cada empresa
            </Link>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export async function DeveloperOverview() {
  return (
    <DevPage
      title="Visão geral"
      description="O SIGRA por dentro, em números, sem contar a sua conta. Só você vê."
      panel={await readOverview()}
    >
      {(data) => <Overview data={data} />}
    </DevPage>
  );
}
