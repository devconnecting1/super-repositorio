import type { Metadata } from "next";

import { MODULES } from "@/data/modules";
import { findSegment, type SegmentId } from "@/data/segments";
import { type DevUsage, MODULE_NAMES } from "@/lib/developer";
import { readPanel } from "@/server/developer";

import { Bars, EmptyList } from "../../_components/stats";
import { counted, DevPage, numberText, Section } from "../_components/panel";

export const metadata: Metadata = {
  title: "Uso do SIGRA",
  robots: { index: false, follow: false },
};

/** O nome de um endereço como aparece no menu; o primeiro que aponta para ele. */
const screenName = (url: string) => Object.entries(MODULES).find(([, entry]) => entry.url === url)?.[0] ?? url;

function Usage({ data }: { data: DevUsage }) {
  return (
    <>
      <Section title="Cadastros por módulo" description="Somando todas as empresas.">
        {data.modules.length === 0 ? (
          <EmptyList>Nada cadastrado ainda.</EmptyList>
        ) : (
          <Bars
            items={data.modules.map((item) => ({
              label: MODULE_NAMES[item.module] ?? item.module,
              value: item.total,
              text: `${numberText(item.total)} · ${numberText(item.recent)} em 7 dias · ${counted(item.companies, "empresa", "empresas")}`,
            }))}
          />
        )}
      </Section>
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Empresas por segmento">
          <Bars
            items={data.segments.map((item) => ({
              label: findSegment(item.segment as SegmentId).name,
              value: item.companies,
            }))}
          />
        </Section>
        <Section title="Módulos desligados" description="O que os donos tiraram do menu.">
          {data.hidden.length === 0 ? (
            <EmptyList>Ninguém desligou módulo.</EmptyList>
          ) : (
            <Bars items={data.hidden.map((item) => ({ label: screenName(item.url), value: item.companies }))} />
          )}
        </Section>
      </div>
    </>
  );
}

export default async function Page() {
  return (
    <DevPage
      title="Uso do SIGRA"
      description="O que as empresas mais usam. Só contagens."
      panel={await readPanel("dev_usage")}
    >
      {(data) => <Usage data={data} />}
    </DevPage>
  );
}
