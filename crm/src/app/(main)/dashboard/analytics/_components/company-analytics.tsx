import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { findSegment } from "@/data/segments";
import type { Account } from "@/lib/account-context.client";
import { lastMonths, monthKey } from "@/lib/brazil-date";
import { countReasons } from "@/lib/lost";
import { modulesOf } from "@/lib/modules-of";
import { companyData } from "@/server/company-data";

import { type Bar, Bars, EmptyList, PageTitle, StatCard } from "../../_components/stats";

const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

function perMonth(dates: (string | undefined)[]): Bar[] {
  return lastMonths(6).map(({ key, label }) => ({
    label,
    value: dates.filter((date) => date && monthKey(date) === key).length,
  }));
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** De onde vêm os contatos e até onde eles chegam, com o que a empresa cadastrou. */
export async function CompanyAnalytics({ account }: { account: Account }) {
  const segment = findSegment(account.segment);
  const has = modulesOf(account.segment, account.teamSize);
  const visits = has("/dashboard/visitas");
  const agenda = visits || has("/dashboard/atendimentos");

  const data = await companyData();
  const [clients, events] = await Promise.all([
    data.listClients(),
    agenda ? data.listEvents(visits ? "visitas" : "atendimentos") : null,
  ]);
  const people = clients ?? [];
  const many = `${segment.contact}s`;
  const title = <PageTitle title="Análises" description={`De onde vêm os seus ${many} e até onde eles chegam.`} />;

  if (people.length === 0) {
    return (
      <div className="flex flex-col gap-4 md:gap-6">
        {title}
        <EmptyList>As análises aparecem depois que você cadastrar o primeiro {segment.contact}.</EmptyList>
      </div>
    );
  }

  const known = segment.channels.map((channel) => channel.name);
  const origins = known.map((name) => ({ label: name, value: people.filter((p) => p.origin === name).length }));
  const other = people.filter((person) => !known.includes(person.origin)).length;
  if (other > 0) origins.push({ label: "Outra origem", value: other });
  // Por etapa conta só quem segue no funil; quem não fechou aparece no quadro dos motivos.
  const stages = segment.stages.map((stage) => ({
    label: stage,
    value: people.filter((person) => !person.lostOn && person.stage === stage).length,
  }));
  const reasons = countReasons(people);
  const last = segment.stages.at(-1) ?? "";
  const arrived = stages.at(-1)?.value ?? 0;
  const month = monthKey(new Date());
  const best = [...origins].sort((a, b) => b.value - a.value)[0];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {title}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={`Total de ${many}`} value={String(people.length)} href="/dashboard/clientes" />
        <StatCard
          label="Novos neste mês"
          value={String(people.filter((person) => person.createdAt && monthKey(person.createdAt) === month).length)}
        />
        <StatCard
          label={`Chegaram em ${last}`}
          value={percent(arrived, people.length)}
          hint={`${arrived} de ${people.length}`}
          href="/dashboard/crm"
        />
        <StatCard label="Origem que mais traz" value={best.label} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:[&>:last-child:nth-child(odd)]:col-span-2">
        <Panel title="Por origem">
          <Bars items={origins} />
        </Panel>
        <Panel title="Por etapa">
          <Bars items={stages} />
        </Panel>
        {reasons.length > 0 && (
          <Panel title="Por que não fecharam">
            <Bars items={reasons} />
          </Panel>
        )}
        <Panel title={`Novos ${many} por mês`}>
          <Bars items={perMonth(people.map((person) => person.createdAt))} />
        </Panel>
        {events && (
          <Panel title={visits ? "Visitas por mês" : "Atendimentos por mês"}>
            <Bars items={perMonth(events.map((event) => event.start))} />
          </Panel>
        )}
      </div>
    </div>
  );
}
