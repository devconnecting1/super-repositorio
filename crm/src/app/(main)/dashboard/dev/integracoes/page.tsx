import type { Metadata } from "next";

import { AI_OPERATIONS, type DevIntegrations, GOOGLE_SERVICES, STRIPE_ENVIRONMENTS } from "@/lib/developer";
import { readPanel } from "@/server/developer";

import { EmptyList, StatCard } from "../../_components/stats";
import { counted, DevPage, momentText, numberText, Row, Rows, Section, Stats } from "../_components/panel";

export const metadata: Metadata = {
  title: "Integrações e IA",
  robots: { index: false, follow: false },
};

const companies = (count: number) => counted(count, "empresa", "empresas");

function Integrations({ data }: { data: DevIntegrations }) {
  const sum = (items: { total: number }[]) => items.reduce((total, item) => total + item.total, 0);
  return (
    <>
      <Stats>
        <StatCard label="Empresas com IA ligada" value={numberText(data.ai_companies)} />
        <StatCard label="Mudanças feitas por IA" value={numberText(sum(data.ai_changes))} hint="Nos últimos 30 dias" />
        <StatCard label="Contas Google ligadas" value={numberText(sum(data.google))} />
        <StatCard
          label="Links de captação ativos"
          value={numberText(data.capture_links)}
          hint={`${numberText(data.capture_30d)} preenchimentos em 30 dias`}
        />
      </Stats>
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Apps de IA conectados">
          {data.ai_apps.length === 0 ? (
            <EmptyList>Nenhum app conectado ainda.</EmptyList>
          ) : (
            <Rows>
              {data.ai_apps.map((app) => (
                <Row
                  key={app.name}
                  title={app.name || "App sem nome"}
                  detail={app.last_used ? `Último uso em ${momentText(app.last_used)}` : "Nunca usado"}
                >
                  {counted(app.active, "conexão ativa", "conexões ativas")} de {numberText(app.total)}
                </Row>
              ))}
            </Rows>
          )}
        </Section>
        <Section title="O que a IA fez em 30 dias">
          {data.ai_changes.length === 0 ? (
            <EmptyList>Nenhuma mudança feita por IA.</EmptyList>
          ) : (
            <Rows>
              {data.ai_changes.map((change) => (
                <Row key={change.op} title={AI_OPERATIONS[change.op] ?? change.op}>
                  {numberText(change.total)}
                </Row>
              ))}
            </Rows>
          )}
        </Section>
        <Section title="Google">
          {data.google.length === 0 ? (
            <EmptyList>Ninguém ligou o Google ainda.</EmptyList>
          ) : (
            <Rows>
              {data.google.map((item) => (
                <Row
                  key={item.service}
                  title={GOOGLE_SERVICES[item.service] ?? item.service}
                  detail={item.broken > 0 ? counted(item.broken, "ligação vencida", "ligações vencidas") : undefined}
                >
                  {counted(item.total, "conta", "contas")}
                </Row>
              ))}
            </Rows>
          )}
        </Section>
        <Section title="Stripe das empresas" description="A conta em que cada uma cobra os próprios clientes.">
          {data.stripe.length === 0 ? (
            <EmptyList>Nenhuma empresa ligou a Stripe.</EmptyList>
          ) : (
            <Rows>
              {data.stripe.map((item) => (
                <Row key={item.environment} title={STRIPE_ENVIRONMENTS[item.environment] ?? item.environment}>
                  {companies(item.total)}
                </Row>
              ))}
            </Rows>
          )}
        </Section>
      </div>
    </>
  );
}

export default async function Page() {
  return (
    <DevPage
      title="Integrações e IA"
      description="O que as empresas ligaram ao SIGRA."
      panel={await readPanel("dev_integrations")}
    >
      {(data) => <Integrations data={data} />}
    </DevPage>
  );
}
