import Link from "next/link";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { DevDatabase, ServerLimits } from "@/lib/developer";
import { sizeText } from "@/lib/storage";
import { readPanel, readServerLimits } from "@/server/developer";

import { EmptyList } from "../../_components/stats";
import { counted, DevPage, Meter, Row, Rows, Section } from "../_components/panel";

export const metadata: Metadata = {
  title: "Banco",
  robots: { index: false, follow: false },
};

const SHOWN_MIGRATIONS = 8;

function Database({ data, server }: { data: DevDatabase; server: ServerLimits }) {
  const files = data.buckets.reduce((total, bucket) => total + bucket.bytes, 0);
  const tables = [...data.tables].sort((a, b) => b.bytes - a.bytes);
  return (
    <>
      <Card>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Meter label="Banco de dados" used={data.database_bytes} total={server.database_mb * 1024 ** 2} />
          <Meter label="Fotos e arquivos" used={files} total={server.storage_gb * 1024 ** 3} />
          <p className="text-muted-foreground text-sm md:col-span-2">
            Os limites são os do servidor “{server.name}”, trocados em{" "}
            <Link href="/dashboard/dev/limites" prefetch={false} className="underline underline-offset-4">
              Limites
            </Link>
            . Postgres {data.version}.
          </p>
        </CardContent>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Tabelas" description="Da maior para a menor.">
          <Rows>
            {tables.map((table) => (
              <Row key={table.name} title={table.name}>
                {counted(table.rows, "linha", "linhas")} · {sizeText(table.bytes)}
              </Row>
            ))}
          </Rows>
        </Section>
        <div className="flex flex-col gap-6">
          <Section title="Pastas de arquivos">
            {data.buckets.length === 0 ? (
              <EmptyList>Nenhuma pasta de arquivos.</EmptyList>
            ) : (
              <Rows>
                {data.buckets.map((bucket) => (
                  <Row key={bucket.name} title={bucket.name}>
                    {counted(bucket.objects, "arquivo", "arquivos")} · {sizeText(bucket.bytes)}
                    <Badge variant={bucket.public ? "destructive" : "secondary"}>
                      {bucket.public ? "Pública" : "Privada"}
                    </Badge>
                  </Row>
                ))}
              </Rows>
            )}
          </Section>
          <Section
            title="Migrações aplicadas"
            description={`${data.migrations.length} no total, a mais nova primeiro.`}
          >
            <Rows>
              {data.migrations.slice(0, SHOWN_MIGRATIONS).map((migration) => (
                <Row key={migration.version} title={migration.name ?? migration.version}>
                  <span className="text-muted-foreground text-xs">{migration.version}</span>
                </Row>
              ))}
            </Rows>
          </Section>
        </div>
      </div>
    </>
  );
}

export default async function Page() {
  const panel = await readPanel("dev_database");
  const server = await readServerLimits();
  return (
    <DevPage title="Banco" description="O que está no Supabase do SIGRA." panel={panel}>
      {(data) => <Database data={data} server={server} />}
    </DevPage>
  );
}
