import Link from "next/link";

import type { Metadata } from "next";

import type { DevRevenue } from "@/lib/developer";
import { findPlan } from "@/lib/plans";
import { formatCurrency } from "@/lib/utils";
import { readPanel } from "@/server/developer";

import { Bars, EmptyList, StatCard } from "../../_components/stats";
import { counted, DevPage, numberText, Section, Stats } from "../_components/panel";

export const metadata: Metadata = {
  title: "Receita",
  robots: { index: false, follow: false },
};

const invoices = (count: number) => counted(count, "fatura", "faturas");

function Revenue({ data }: { data: DevRevenue }) {
  return (
    <>
      <Stats>
        <StatCard label="Receita por mês" value={formatCurrency(data.monthly_revenue)} />
        <StatCard
          label="Assinantes"
          value={numberText(data.subscribers)}
          hint={`${numberText(data.agreed)} com valor combinado`}
        />
        <StatCard
          label="Recebido em 30 dias"
          value={formatCurrency(data.paid_30d.value)}
          hint={invoices(data.paid_30d.count)}
        />
        <StatCard label="A vencer" value={formatCurrency(data.open.value)} hint={invoices(data.open.count)} />
        <StatCard label="Atrasado" value={formatCurrency(data.late.value)} hint={invoices(data.late.count)} />
        <StatCard label="Em teste grátis" value={numberText(data.trials_active)} />
        <StatCard label="Testes que vencem em 7 dias" value={numberText(data.trials_ending_7d)} />
        <StatCard label="Testes que não assinaram" value={numberText(data.trials_expired)} />
      </Stats>
      <Section title="Assinantes por plano">
        {data.plans.length === 0 ? (
          <EmptyList>Ninguém assinou ainda.</EmptyList>
        ) : (
          <Bars
            items={data.plans.map((item) => ({
              label: findPlan(item.plan)?.name ?? "Plano antigo",
              value: item.companies,
              text: `${numberText(item.companies)} · ${formatCurrency(item.value)}`,
            }))}
          />
        )}
      </Section>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link href="/dashboard/admin/assinaturas" prefetch={false} className="underline underline-offset-4">
          Quem pagou e quem deve
        </Link>
        <Link href="/dashboard/admin/lucro" prefetch={false} className="underline underline-offset-4">
          Lucro por cenário
        </Link>
      </div>
    </>
  );
}

export default async function Page() {
  return (
    <DevPage title="Receita" description="A mensalidade do SIGRA." panel={await readPanel("dev_revenue")}>
      {(data) => <Revenue data={data} />}
    </DevPage>
  );
}
