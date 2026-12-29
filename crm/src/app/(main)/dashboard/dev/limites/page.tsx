import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDay, todayInBrazil } from "@/lib/brazil-date";
import type { DevLimitCompany, DevLimits, ServerLimits } from "@/lib/developer";
import { nearFull, percentOf, promisedBy } from "@/lib/limits";
import { findPlan, PLANS } from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { readPanel, readServerLimits } from "@/server/developer";

import { EmptyList } from "../../_components/stats";
import { counted, DevPage, Meter, numberText, Section } from "../_components/panel";
import { ServerLimitsForm } from "./_components/server-limits-form";

export const metadata: Metadata = {
  title: "Limites",
  robots: { index: false, follow: false },
};

const MB = 1024 ** 2;
const GB = 1024 ** 3;

const DOWNLOAD_GB: Record<string, number | null> = Object.fromEntries(PLANS.map((plan) => [plan.id, plan.downloadGb]));

const gbText = (value: number) => `${numberText(value)} GB`;

function situation(company: DevLimitCompany, today: string) {
  if (company.subscribed) return `Plano ${findPlan(company.plan)?.name ?? "contratado"}`;
  if (!company.trial_ends_at) return "Sem assinatura";
  return company.trial_ends_at >= today ? `Teste até ${formatDay(company.trial_ends_at)}` : "Teste terminado";
}

/** O quanto o espaço está cheio, para ordenar; sem teto, vai para o fim. */
const fullness = (company: DevLimitCompany) =>
  company.storage_total === null ? -1 : percentOf(company.storage_used, company.storage_total);

function Server({ data, server }: { data: DevLimits; server: ServerLimits }) {
  return (
    <Section title={`Servidor: ${server.name}`} description="O total do SIGRA, somando todas as contas.">
      <Card>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Meter label="Banco de dados" used={data.database_bytes} total={server.database_mb * MB} />
          <Meter label="Fotos e arquivos" used={data.storage_bytes} total={server.storage_gb * GB} />
          <p className="text-muted-foreground text-sm md:col-span-2">
            Downloads: {gbText(server.egress_gb)} por mês. O SIGRA não mede o que já saiu; o número aparece no painel do
            servidor.
          </p>
        </CardContent>
      </Card>
    </Section>
  );
}

function Sold({ data, server }: { data: DevLimits; server: ServerLimits }) {
  const promised = promisedBy(data.companies, DOWNLOAD_GB, todayInBrazil());
  const over = promised.storage > server.storage_gb * GB || promised.downloads > server.egress_gb;
  return (
    <Section
      title="Prometido nos planos"
      description="A soma dos limites de quem assina e de quem está em teste grátis, contra o que o servidor aguenta."
    >
      <Card>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Meter label="Fotos e arquivos prometidos" used={promised.storage} total={server.storage_gb * GB} />
          <Meter
            label="Downloads por mês prometidos"
            used={promised.downloads}
            total={server.egress_gb}
            format={gbText}
          />
          {over && (
            <p className="text-destructive text-sm md:col-span-2">
              Se todos usarem o que o plano dá, não cabe neste servidor.
            </p>
          )}
          {promised.unlimited > 0 && (
            <p className="text-muted-foreground text-sm md:col-span-2">
              Fora desta soma: {counted(promised.unlimited, "empresa", "empresas")} sem teto de espaço.
            </p>
          )}
        </CardContent>
      </Card>
    </Section>
  );
}

function CompanyMeters({ company }: { company: DevLimitCompany }) {
  if (company.own_project) {
    return (
      <p className="text-muted-foreground text-sm">
        Os cadastros e arquivos estão no projeto próprio desta empresa e não entram nestas contas.
      </p>
    );
  }

  const storage =
    company.storage_total === null ? (
      <p className="text-sm">Fotos e arquivos: {sizeText(company.storage_used)}, sem teto</p>
    ) : (
      <Meter label="Fotos e arquivos" used={company.storage_used} total={company.storage_total} />
    );
  const people =
    company.seats === null ? (
      <p className="text-sm">{counted(company.people, "pessoa", "pessoas")}, sem teto</p>
    ) : (
      <Meter label="Pessoas" used={company.people} total={company.seats} format={numberText} quiet />
    );
  const photos =
    company.photo_limit === null ? (
      <p className="text-sm">{counted(company.most_photos, "foto", "fotos")} no imóvel com mais fotos</p>
    ) : (
      <Meter
        label="Fotos por imóvel"
        used={company.most_photos}
        total={company.photo_limit}
        format={numberText}
        quiet
      />
    );

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {storage}
      {people}
      {company.most_photos > 0 && photos}
    </div>
  );
}

function Company({ company, today }: { company: DevLimitCompany; today: string }) {
  const full = nearFull(company.storage_used, company.storage_total) && !company.own_project;
  return (
    <li className="flex flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-sm font-medium break-words">{company.name}</p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{situation(company, today)}</Badge>
          {full && <Badge variant="destructive">Quase cheio</Badge>}
        </div>
      </div>
      <CompanyMeters company={company} />
    </li>
  );
}

function Companies({ data }: { data: DevLimits }) {
  const today = todayInBrazil();
  const companies = [...data.companies].sort((a, b) => fullness(b) - fullness(a));
  return (
    <Section title="Cada empresa" description="Quanto cada uma usa do próprio plano. As mais cheias primeiro.">
      {companies.length === 0 ? (
        <EmptyList>Nenhuma empresa criou conta ainda.</EmptyList>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {companies.map((company) => (
            <Company key={company.id} company={company} today={today} />
          ))}
        </ul>
      )}
    </Section>
  );
}

export default async function Page() {
  const panel = await readPanel("dev_limits");
  const server = await readServerLimits();
  return (
    <DevPage title="Limites" description="O que o servidor aguenta e o que cada empresa usa." panel={panel}>
      {(data) => (
        <>
          <Server data={data} server={server} />
          <Sold data={data} server={server} />
          <Companies data={data} />
          <Section
            title="Limites do servidor"
            description="Trocou de servidor? Ajuste aqui, sem publicar o SIGRA de novo."
          >
            <ServerLimitsForm limits={server} />
          </Section>
        </>
      )}
    </DevPage>
  );
}
