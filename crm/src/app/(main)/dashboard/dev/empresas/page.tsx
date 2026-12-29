import Link from "next/link";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { findSegment, type SegmentId } from "@/data/segments";
import type { DevCompany } from "@/lib/developer";
import { findPlan } from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";
import { readPanel } from "@/server/developer";

import { Bars, EmptyList } from "../../_components/stats";
import { counted, DevPage, dayText, Row, Rows, Section } from "../_components/panel";

export const metadata: Metadata = {
  title: "Empresas",
  robots: { index: false, follow: false },
};

const segmentName = (segment: string) => findSegment(segment as SegmentId).name;

function situation(company: DevCompany) {
  if (company.late) return { label: "Fatura atrasada", variant: "destructive" as const };
  if (company.subscribed) {
    const plan = findPlan(company.plan)?.name ?? "Assinante";
    return {
      label: company.value === null ? plan : `${plan} · ${formatCurrency(company.value)}`,
      variant: "secondary" as const,
    };
  }
  if (company.trial_ends_at) {
    const day = company.trial_ends_at.split("-").reverse().join("/");
    return { label: `Teste até ${day}`, variant: "outline" as const };
  }
  return { label: "Sem assinatura", variant: "outline" as const };
}

function detail(company: DevCompany) {
  const usage = company.own_project
    ? "cadastros e arquivos no projeto próprio"
    : `${counted(company.items, "cadastro", "cadastros")} · ${sizeText(company.storage_bytes)} em arquivos`;
  return [
    segmentName(company.segment),
    counted(company.people, "pessoa", "pessoas"),
    usage,
    `desde ${dayText(company.created_at)}`,
  ].join(" · ");
}

function Companies({ companies }: { companies: DevCompany[] }) {
  if (companies.length === 0) return <EmptyList>Nenhuma empresa criou conta ainda.</EmptyList>;

  const segments = new Map<string, number>();
  for (const company of companies) {
    const name = segmentName(company.segment);
    segments.set(name, (segments.get(name) ?? 0) + 1);
  }

  return (
    <>
      <Section title="Por segmento">
        <Bars items={[...segments].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)} />
      </Section>
      <Section title="Todas" description="Só os totais: o que cada empresa cadastra não abre aqui.">
        <Rows>
          {companies.map((company) => {
            const { label, variant } = situation(company);
            return (
              <Row key={company.id} title={company.name} detail={detail(company)}>
                <Badge variant={variant}>{label}</Badge>
                {company.ai && <Badge variant="outline">IA ligada</Badge>}
                {company.google && <Badge variant="outline">Google</Badge>}
                {company.stripe && <Badge variant="outline">Stripe própria</Badge>}
              </Row>
            );
          })}
        </Rows>
        <Link href="/dashboard/admin/assinaturas" prefetch={false} className="text-sm underline underline-offset-4">
          Trocar plano ou segmento em Quem pagou
        </Link>
      </Section>
    </>
  );
}

export default async function Page() {
  return (
    <DevPage title="Empresas" description="Quem usa o SIGRA e quanto usa." panel={await readPanel("dev_companies")}>
      {(companies) => <Companies companies={companies} />}
    </DevPage>
  );
}
